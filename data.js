// かなづかいどっちの問題を作る（ブラウザと node の両方で使う）。
// 中身は、文化庁「現代仮名遣い」（昭和61年内閣告示第1号）の本文 第1・第2・付記に書いてあることだけ（2026-11-17 に読んだ。要点は共有フォルダ games/kanazukai-research.md）。
// 1問は、発音（カタカナ）と意味を見て、本則どおりのかなの書き方を選ぶ。正解したら2段目「どの決まりで？」を選ぶ。
// 許容のある語（せかいじゅう・いなずま など、一語の意識で「じ・ず」が本則で「ぢ・づ」も書ける語）は問題にしない。
// 乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。同じ tag なら、どの端末でも同じ問題になる。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const BASE = "https://www.bunka.go.jp/kokugo_nihongo/sisaku/joho/joho/kijun/naikaku/gendaikana/";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    idx: ["文化庁「現代仮名遣い」（昭和61年内閣告示第1号）", BASE + "index.html"],
    d1: ["文化庁「現代仮名遣い」本文 第1（原則）", BASE + "honbun_dai1.html"],
    d2: ["文化庁「現代仮名遣い」本文 第2（表記の慣習による特例）・付記", BASE + "honbun_dai2.html"],
  };

  // 2段目「どの決まりで？」
  const GROUPS = {
    genso: { name: "のばす音は母音を添える", sub: "ア列は「あ」、オ列は「う」など" },
    joshi: { name: "助詞と「いう」の書き方", sub: "発音とちがう字で書く特例" },
    renko: { name: "同じ音が続いて濁る", sub: "2つ目を「ぢ・づ」で書く" },
    rengo: { name: "2つの語が合わさって濁る", sub: "もとの「ち・つ」を生かして書く" },
    jizu: { name: "「じ・ず」で書く", sub: "音読みで濁る語・同じ音の連続でない語" },
    oo: { name: "オ列ののばす音を「お」で", sub: "決まった語だけの特例" },
    ei: { name: "エ列に「い」を添える", sub: "「エー」と発音しても" },
  };
  const GRP_WHY = {
    genso: "第1：のばす音は、ア列に「あ」、イ列に「い」、ウ列に「う」、エ列に「え」、オ列に「う」を添えて書きます（おかあさん・おとうさん・きょう）。",
    joshi: "第2：助詞の「を・は・へ」は、発音とちがっても「を・は・へ」と書きます（本を読む・こんにちは・駅へ）。動詞の「いう」も「いう」と書きます。",
    renko: "第2：同じ音が続いて2つ目が濁るときは「ぢ・づ」で書きます（ちぢむ・つづく・つづみ）。",
    rengo: "第2：2つの語が合わさって濁るときは「ぢ・づ」で書きます（はなぢ・みかづき・てづくり）。",
    jizu: "第2：漢字の音読みで濁っている語（じめん・ずが・ぬのじ）や、同じ音の連続でない語（いちじく・いちじるしい）は「じ・ず」で書きます。",
    oo: "第2：おおきい・こおり・とおる など決まった語は、オ列ののばす音を「お」で書きます（歴史的仮名遣いで「ほ・を」だった語）。",
    ei: "付記：「とけい・えいが」のように、「エー」と発音しても、エ列に「い」を添えて書きます。",
  };
  const MEDIA = { kotoba: "ことば", bun: "短い文" };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end

  // 選び肢：やさしいは3つ（まぎらわしい書き方 ng[0] を入れない）、ふつうは4つ、むずかしいは4つ（ng[0] を必ず入れる）
  function distract(R, ng, lv) {
    const idx = ng.map((_, i) => i), rest = idx.slice(1);
    if (lv === 0) return pickN(R, rest, 2);
    if (lv === 1) return pickN(R, idx, 3);
    return [0, ...pickN(R, rest, 2)];
  }
  function lvl(ans, ng, snd, hints) {
    return (R, lv) => {
      const si = ri(R, 0, hints.length - 1), ds = distract(R, ng, lv);
      const q = `「${snd}」（${hints[si]}）　どの書き方？`;
      return { type: "act", q, opts: shuffle(R, [ans, ...ds.map((i) => ng[i])]), ans, rev: false, v: `${si}:${ds.join(".")}` };
    };
  }
  // id・難しさ・答え・発音・決まり・札・まちがいの書き方（先頭がまぎらわしいもの）・意味のヒント（2つ）・ヒント1・ヒント2・説明
  const K = (id, lv, ans, snd, grp, col, ng, hints, look, key, why) => ({ id, lv, ans, snd, grp, col, ng, name: `${ans}（${snd}）`, look, key, why, src: [grp === "genso" ? "d1" : "d2"], make: lvl(ans, ng, snd, hints) });

  const KINDS = [
    // ---- やさしい ----
    K("e_otousan", 0, "おとうさん", "オトーサン", "genso", "kotoba", ["おとおさん", "おとーさん", "おとさん", "おとうさーん"], ["父のこと", "家族の呼び名"], "オ列ののばす音です。", "オ列は「う」を添えます。",
      "おとうさん は、オ列ののばす音なので「う」を添えて書きます。"),
    K("e_kyou", 0, "きょう", "キョー", "genso", "kotoba", ["きょお", "きょー", "きょぉ", "きょ"], ["今日", "この日"], "オ列ののばす音です。", "「きょ」のあとに「う」を添えます。",
      "きょう（今日）は、オ列ののばす音なので「う」を添えて書きます。"),
    K("e_okaasan", 0, "おかあさん", "オカーサン", "genso", "kotoba", ["おかーさん", "おかさん", "おかぁさん", "おかわさん"], ["母のこと", "家族の呼び名"], "ア列ののばす音です。", "ア列は「あ」を添えます。",
      "おかあさん は、ア列ののばす音なので「あ」を添えて書きます。"),
    K("e_ohayou", 0, "おはよう", "オハヨー", "genso", "kotoba", ["おはよお", "おはよー", "おはよ", "おわよう"], ["朝のあいさつ", "朝に会ったとき"], "オ列ののばす音です。", "「よ」のあとに「う」を添えます。",
      "おはよう は、オ列ののばす音なので「う」を添えて書きます。"),
    K("e_konnichiwa", 0, "こんにちは", "コンニチワ", "joshi", "bun", ["こんにちわ", "こんにちあ", "こにちは", "こんにちや"], ["昼のあいさつ", "昼に会ったとき"], "もとは「今日は」の「は」です。", "助詞の「は」は「は」と書きます。",
      "こんにちは の「は」は、もとは助詞なので「は」と書きます。"),
    K("e_honwoyomu", 0, "ほんをよむ", "ホンオヨム", "joshi", "bun", ["ほんおよむ", "ほんよむ", "ほんうよむ", "ほんをよお"], ["本・読む", "本・目で追う"], "「オ」は助詞です。", "助詞の「オ」は「を」と書きます。",
      "ほんをよむ の「を」は助詞なので、「を」と書きます。"),
    K("e_chidimu", 0, "ちぢむ", "チジム", "renko", "kotoba", ["ちじむ", "ちづむ", "ちしむ", "ちちむ"], ["縮む", "小さくなる"], "「ち」が続いて濁っています。", "同じ音が続いて濁ると「ぢ」です。",
      "ちぢむ は、「ち」が続いて2つ目が濁るので「ぢ」と書きます。"),
    K("e_hanadi", 0, "はなぢ", "ハナジ", "rengo", "kotoba", ["はなじ", "はなち", "はなず", "はなぢい"], ["鼻血", "鼻から出る血"], "「はな」と「ち」が合わさった語です。", "もとの「ち（血）」を生かして「ぢ」です。",
      "はなぢ は、「はな」と「ち（血）」が合わさって濁るので「ぢ」と書きます。"),
    K("e_ookii", 0, "おおきい", "オーキイ", "oo", "kotoba", ["おうきい", "おーきい", "おきい", "おおきいい"], ["大きい", "サイズがある"], "オ列ののばす音ですが、特例の語です。", "「お」を添える決まった語です。",
      "おおきい は、オ列ののばす音を「お」で書く特例の語です。"),
    K("e_tokei", 0, "とけい", "トケー", "ei", "kotoba", ["とけえ", "とけー", "とけ", "ときい"], ["時計", "時間を知る道具"], "エ列ののばす音に聞こえます。", "エ列に「い」を添えます。",
      "とけい は、「エー」と発音しても、エ列に「い」を添えて書きます（付記）。"),
    // ---- ふつう ----
    K("n_neesan", 1, "ねえさん", "ネーサン", "genso", "kotoba", ["ねいさん", "ねーさん", "ねさん", "ねぇさん"], ["姉のこと", "家族の呼び名"], "エ列ののばす音です。", "この語は「え」を添えます。",
      "ねえさん は、エ列ののばす音なので「え」を添えて書きます。"),
    K("n_ekiheiku", 1, "えきへいく", "エキエイク", "joshi", "bun", ["えきえいく", "えきいく", "えきへえいく", "えきでいく"], ["駅・行く", "駅・向かう"], "「エ」は向かう先を表す助詞です。", "助詞の「エ」は「へ」と書きます。",
      "えきへいく の「へ」は助詞なので、「へ」と書きます。"),
    K("n_tsuduku", 1, "つづく", "ツズク", "renko", "kotoba", ["つずく", "つぢく", "つすく", "つつく"], ["続く", "切れずに次へ"], "「つ」が続いて濁っています。", "同じ音が続いて濁ると「づ」です。",
      "つづく は、「つ」が続いて2つ目が濁るので「づ」と書きます。"),
    K("n_mikaduki", 1, "みかづき", "ミカズキ", "rengo", "kotoba", ["みかずき", "みかつき", "みかぢき", "みかづきい"], ["三日月", "細い月"], "「みか」と「つき」が合わさった語です。", "もとの「つき」を生かして「づ」です。",
      "みかづき は、「みか」と「つき（月）」が合わさって濁るので「づ」と書きます。"),
    K("n_tedukuri", 1, "てづくり", "テズクリ", "rengo", "kotoba", ["てずくり", "てつくり", "てぢくり", "でづくり"], ["手作り", "手で作った"], "「て」と「つくり」が合わさった語です。", "もとの「つくり」を生かして「づ」です。",
      "てづくり は、「て」と「つくり」が合わさって濁るので「づ」と書きます。"),
    K("n_koori", 1, "こおり", "コーリ", "oo", "kotoba", ["こうり", "こーり", "こをり", "こり"], ["氷", "冷たくかたい水"], "オ列ののばす音ですが、特例の語です。", "「お」を添える決まった語です。",
      "こおり は、オ列ののばす音を「お」で書く特例の語です。"),
    K("n_tooru", 1, "とおる", "トール", "oo", "kotoba", ["とうる", "とーる", "とをる", "とる"], ["通る", "道を行く"], "オ列ののばす音ですが、特例の語です。", "「お」を添える決まった語です。",
      "とおる は、オ列ののばす音を「お」で書く特例の語です。"),
    K("n_eiga", 1, "えいが", "エーガ", "ei", "kotoba", ["ええが", "えーが", "えが", "えいがあ"], ["映画", "映画館で見るもの"], "エ列ののばす音に聞こえます。", "エ列に「い」を添えます。",
      "えいが は、「エー」と発音しても、エ列に「い」を添えて書きます（付記）。"),
    K("n_aruiwa", 1, "あるいは", "アルイワ", "joshi", "bun", ["あるいわ", "あるわ", "あるいや", "あるいあ"], ["または", "それとも"], "もとは助詞の「は」です。", "助詞の「は」は「は」と書きます。",
      "あるいは の「は」は、もとは助詞なので「は」と書きます。"),
    K("n_monowoiu", 1, "ものをいう", "モノオユー", "joshi", "bun", ["ものをゆう", "ものおゆう", "ものおいう", "ものをいゆう"], ["物・言う", "口に出して話す"], "「ユー」は動詞の「言う」です。", "「言う」は「いう」と書きます。",
      "ものをいう の「いう」は、発音が「ユー」でも「いう」と書きます。「を」も助詞なので「を」です。"),
    // ---- むずかしい ----
    K("h_chikadika", 2, "ちかぢか", "チカジカ", "rengo", "kotoba", ["ちかじか", "ちかちか", "ちかづか", "ちかぢかあ"], ["近々", "近いうちに"], "「ちか」と「ちか」が合わさった語です。", "もとの「ちか」を生かして「ぢ」です。",
      "ちかぢか は、「ちか」と「ちか」が合わさって濁るので「ぢ」と書きます。"),
    K("h_kodutsumi", 2, "こづつみ", "コズツミ", "rengo", "kotoba", ["こずつみ", "こつつみ", "こづずみ", "こぢつみ"], ["小包", "送る荷物"], "「こ」と「つつみ」が合わさった語です。", "もとの「つつみ」を生かして「づ」です。",
      "こづつみ は、「こ」と「つつみ（包み）」が合わさって濁るので「づ」と書きます。"),
    K("h_okodukai", 2, "おこづかい", "オコズカイ", "rengo", "kotoba", ["おこずかい", "おこつかい", "おこぢかい", "おこづかえ"], ["小遣い", "自由に使えるお金"], "「こ」と「つかい」が合わさった語です。", "もとの「つかい」を生かして「づ」です。",
      "おこづかい は、「こ」と「つかい（遣い）」が合わさって濁るので「づ」と書きます。"),
    K("h_tsudumi", 2, "つづみ", "ツズミ", "renko", "kotoba", ["つずみ", "つじみ", "つすみ", "つつみ"], ["鼓", "手で打つ楽器"], "「つ」が続いて濁っています。", "同じ音が続いて濁ると「づ」です。",
      "つづみ は、「つ」が続いて2つ目が濁るので「づ」と書きます。"),
    K("h_jimen", 2, "じめん", "ジメン", "jizu", "kotoba", ["ぢめん", "しめん", "ちめん", "じめえん"], ["地面", "土の上"], "「地」の音読みで濁っています。", "音読みで濁る語は「じ」です。",
      "じめん（地面）は、漢字の音読みで濁っているので「じ」と書きます。「ち」が濁ったのではありません。"),
    K("h_zuga", 2, "ずが", "ズガ", "jizu", "kotoba", ["づが", "すが", "ずか", "ずうが"], ["図画", "絵をかくこと"], "「図」の音読みで濁っています。", "音読みで濁る語は「ず」です。",
      "ずが（図画）は、漢字の音読みで濁っているので「ず」と書きます。"),
    K("h_nunoji", 2, "ぬのじ", "ヌノジ", "jizu", "kotoba", ["ぬのぢ", "ぬのし", "ぬのち", "ぬのじい"], ["布地", "服を作る布"], "「地」の音読みで濁っています。", "音読みで濁る語は「じ」です。",
      "ぬのじ（布地）は、「地」の音読みで濁っているので「じ」と書きます。"),
    K("h_ichijirushii", 2, "いちじるしい", "イチジルシイ", "jizu", "kotoba", ["いちぢるしい", "いちしるしい", "いちじるし", "いぢじるしい"], ["著しい", "目立ってはっきり"], "「ち」と「じ」は同じ音の連続ではありません。", "同じ音の連続でないので「じ」です。",
      "いちじるしい は、同じ音が続いて濁る語ではないので「じ」と書きます（本文の注意に挙がっています）。"),
    K("h_ichijiku", 2, "いちじく", "イチジク", "jizu", "kotoba", ["いちぢく", "いちしく", "いちちく", "いちずく"], ["果物の名前", "秋に実る果物"], "「ち」と「じ」は同じ音の連続ではありません。", "同じ音の連続でないので「じ」です。",
      "いちじく は、同じ音が続いて濁る語ではないので「じ」と書きます（本文の注意に挙がっています）。"),
    K("h_tooi", 2, "とおい", "トーイ", "oo", "kotoba", ["とうい", "とーい", "とい", "とをい"], ["遠い", "はなれている"], "オ列ののばす音ですが、特例の語です。", "「お」を添える決まった語です。",
      "とおい は、オ列ののばす音を「お」で書く特例の語です。"),
    K("h_honoo", 2, "ほのお", "ホノー", "oo", "kotoba", ["ほのう", "ほのー", "ほのを", "ほの"], ["炎", "燃える火"], "オ列ののばす音ですが、特例の語です。", "「お」を添える決まった語です。",
      "ほのお は、オ列ののばす音を「お」で書く特例の語です。"),
    K("h_teinei", 2, "ていねい", "テーネー", "ei", "kotoba", ["ていねえ", "てえねえ", "てーねー", "ていねー"], ["丁寧", "心をこめて"], "エ列ののばす音に聞こえます。", "エ列に「い」を添えます。",
      "ていねい は、「エー」と発音しても、エ列に「い」を添えて書きます（付記）。"),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  const GRP_OF = Object.fromEntries(KINDS.map((k) => [k.id, k.grp]));

  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end

  function make(tag) {
    const [kind] = String(tag).split("|"), k = BY[kind];
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.col], src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;

  // 2026-12-25 から：今日の5問・上級は、前の日々に出た種類を避ける（毎日遊ぶ人が「昨日もやった」と感じない。前の日々は書き換えない）
  const FRESH_FROM = "2026-12-25", DAY = 864e5, KEEP = [0, 0, 0], KEEP_H = 2; // KEEP[lv]＝今日の問題で避ける前の日数・KEEP_H＝上級で避ける前の日数
  const dnum = (d) => Math.floor(Date.parse(d + "T00:00:00Z") / DAY), dstr = (n) => new Date(n * DAY).toISOString().slice(0, 10);
  function oldKinds(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    const R2 = rng(seedOf("hard:" + date)), hh = pickN(R2, kindsOf(2).filter((x) => x !== h[0]), 3);
    return { e, n, h, hh };
  }
  // 避けたうえで足りなければ、避ける種類からも選ぶ（種類が少ないとき）
  function pickFresh(R, all, n, avoid) {
    const pool = all.filter((x) => !avoid.has(x));
    return pool.length >= n ? pickN(R, pool, n) : [...pool, ...pickN(R, all.filter((x) => avoid.has(x)), n - pool.length)];
  }
  const PLAN = new Map(); // 日付 → 5問・上級の種類（FRESH_FROM 以降を前から順に作る）
  function planOf(date) {
    const t = dnum(date);
    if (t < dnum(FRESH_FROM)) return oldKinds(date);
    for (let x = dnum(FRESH_FROM); x <= t; x++) {
      const ds = dstr(x); if (PLAN.has(ds)) continue;
      const back = (hard, k) => { const s = new Set(); for (let i = 1; i <= k; i++) { const p = PLAN.get(dstr(x - i)) || oldKinds(dstr(x - i)); (hard ? p.hh : [...p.e, ...p.n, ...p.h]).forEach((id) => s.add(id)); } return s; };
      const R = rng(seedOf("day:" + ds));
      const e = pickFresh(R, kindsOf(0), 2, back(false, KEEP[0])), n = pickFresh(R, kindsOf(1), 2, back(false, KEEP[1])), h = pickFresh(R, kindsOf(2), 1, back(false, KEEP[2]));
      const avoidH = back(true, KEEP_H); avoidH.add(h[0]);
      PLAN.set(ds, { e, n, h, hh: pickFresh(rng(seedOf("hard:" + ds)), kindsOf(2), 3, avoidH) });
    }
    return PLAN.get(date);
  }
  function dailyTags(date) {
    const p = planOf(date);
    return [...p.e, ...p.n, ...p.h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    return planOf(date).hh.map((id, i) => `${id}|${date}:h${i}`);
  }

  const KNZ = { KINDS, BY, GROUPS, GRP_OF, GRP_WHY, LV, SRC, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = KNZ; else root.KNZ = KNZ;
})(typeof self !== "undefined" ? self : this);
