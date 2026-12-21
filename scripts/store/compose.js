// 15 言語のスクリーンショット（キャプションの帯つき）とフィーチャーグラフィックを作る
const { chromium } = require('playwright');
const fs = require('fs');
const SP = process.argv[2], OUT = process.argv[3];
const CAP = JSON.parse(fs.readFileSync(SP + '/captions.json', 'utf8'));
const TITLES = JSON.parse(fs.readFileSync(SP + '/titles.json', 'utf8'));
const FONT = { 'ja-JP': 'Noto Serif JP', 'ko-KR': 'Noto Serif KR', 'zh-TW': 'Noto Serif TC', th: 'Noto Serif Thai', ar: 'Noto Naskh Arabic' };
const fontOf = (l) => FONT[l] || 'Noto Serif';
const LANG = { 'ja-JP': 'ja', 'ko-KR': 'ko', 'zh-TW': 'zh-Hant', th: 'th', ar: 'ar', vi: 'vi', 'ru-RU': 'ru', 'tr-TR': 'tr', id: 'id', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it', 'pt-BR': 'pt', 'es-419': 'es', 'en-US': 'en' };
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Noto+Serif:wght@600;700&family=Noto+Serif+JP:wght@600;700&family=Noto+Serif+KR:wght@600;700&family=Noto+Serif+TC:wght@600;700&family=Noto+Serif+Thai:wght@600;700&family=Noto+Naskh+Arabic:wght@600;700&display=block';
const SHOTS = ['1-sparkler', '2-drop', '3-catch', '4-more', '5-title'];
(async () => {
  const b = await chromium.launch();
  const problems = [];
  for (const loc of Object.keys(CAP).filter(l => !process.env.LOCS || process.env.LOCS.split(',').includes(l))) {
    const rtl = loc === 'ar';
    const dir = `${OUT}/${loc}/images`;
    fs.mkdirSync(`${dir}/phoneScreenshots`, { recursive: true });
    const font = fontOf(loc);
    // --- スクリーンショット ---
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    for (let i = 0; i < 5; i++) {
      const img = SHOTS[i] === '5-title' ? (loc === 'ja-JP' ? '5-title-ja' : '5-title-en') : SHOTS[i];
      const text = CAP[loc][i];
      await p.setContent(`<!doctype html><html lang="${LANG[loc]}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
        <link href="${FONTS_CSS}" rel="stylesheet">
        <style>
          html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #05060d; }
          .bg { position: absolute; inset: 0; background: url(http://localhost:8124/${img}.png) center / 1080px 1920px no-repeat; }
          .band { position: absolute; left: 0; right: 0; top: 0; padding: 120px 70px 190px; text-align: center;
            background: linear-gradient(180deg, rgba(5,6,13,.94) 0%, rgba(5,6,13,.82) 52%, rgba(5,6,13,0) 100%); }
          .cap { font-family: '${font}', serif; font-weight: 700; font-size: ${['ja-JP','zh-TW','ko-KR'].includes(loc) ? 74 : 70}px; line-height: 1.38; color: #fff1d6;
            text-shadow: 0 0 30px rgba(255,140,50,.85), 0 0 80px rgba(255,90,20,.45); word-break: ${['ja-JP','zh-TW'].includes(loc) ? 'normal' : 'keep-all'}; overflow-wrap: anywhere; white-space: pre-line; }
          html[lang="ja"] .cap, html[lang="zh-Hant"] .cap { line-break: strict; }
        </style></head><body><div class="bg"></div><div class="band"><div class="cap" id="cap"></div></div></body></html>`, { waitUntil: 'networkidle' });
      await p.evaluate((t) => { document.getElementById('cap').textContent = t; }, text);
      await p.evaluate(async ([f, t]) => { await document.fonts.load(`700 70px "${f}"`, t); await document.fonts.ready; }, [font, text]);
      const ok = await p.evaluate(([f, t]) => document.fonts.check(`700 70px "${f}"`, t), [font, text]);
      if (!ok) problems.push(`${loc} shot ${i + 1}: font not loaded`);
      // 帯が画面の上 25% に収まっているか
      const h = await p.evaluate(() => document.getElementById('cap').getBoundingClientRect().bottom);
      if (h > 520) problems.push(`${loc} shot ${i + 1}: caption too tall (${Math.round(h)}px)`);
      await p.screenshot({ path: `${dir}/phoneScreenshots/${i + 1}.png` });
    }
    await p.close();
    // --- フィーチャーグラフィック ---
    const title = TITLES[loc];
    const m = title.match(/^(.*?[:：])\s*(.*)$/);
    let [l1, l2] = m ? [m[1], m[2]] : [title, ''];
    // 日本語は「〜する」のあとで改行して、単語の途中で折り返さないようにする（文字は変えない）
    if (loc === 'ja-JP') l2 = l2.replace('する', 'する\n');
    const g = await b.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 2 });
    await g.setContent(`<!doctype html><html lang="${LANG[loc]}" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
      <link href="${FONTS_CSS}" rel="stylesheet">
      <style>
        html, body { margin: 0; width: 1024px; height: 500px; overflow: hidden; background: #05060d; }
        .bg { position: absolute; inset: 0; background: url(http://localhost:8124/1-sparkler.png) no-repeat; background-size: 1024px auto; background-position: 0 -${Math.round(400 * 1024 / 1080)}px; ${rtl ? 'transform: scaleX(-1);' : ''} }
        .shade { position: absolute; inset: 0; background: linear-gradient(${rtl ? '270deg' : '90deg'}, rgba(5,6,13,.92) 0%, rgba(5,6,13,.7) 34%, rgba(5,6,13,0) 58%); }
        .txt { position: absolute; top: 0; bottom: 0; ${rtl ? 'right' : 'left'}: 56px; width: 500px; display: flex; flex-direction: column; justify-content: center; color: #ffe8c2;
          font-family: '${font}', serif; font-weight: 700; text-align: ${rtl ? 'right' : 'left'}; }
        .l1 { font-size: 64px; line-height: 1.25; text-shadow: 0 0 18px rgba(255,140,50,.85), 0 0 50px rgba(255,90,20,.5); }
        .l2 { white-space: pre-line; margin-top: 14px; font-size: 32px; line-height: 1.35; color: rgba(255,236,206,.95); text-shadow: 0 0 12px rgba(255,120,40,.6); }
      </style></head><body><div class="bg"></div><div class="shade"></div><div class="txt"><div class="l1" id="l1"></div><div class="l2" id="l2"></div></div></body></html>`, { waitUntil: 'networkidle' });
    await g.evaluate(([a, c]) => { document.getElementById('l1').textContent = a; document.getElementById('l2').textContent = c; }, [l1, l2]);
    await g.evaluate(async ([f, t]) => { await document.fonts.load(`700 40px "${f}"`, t); await document.fonts.ready; }, [font, title]);
    // 1 行目と 2 行目を、はみ出さない大きさまで縮める
    await g.evaluate(() => {
      for (const [id, min] of [['l1', 30], ['l2', 18]]) {
        const el = document.getElementById(id); let s = parseFloat(getComputedStyle(el).fontSize);
        const maxLines = id === 'l1' ? 1 : 2;
        const lh = () => parseFloat(getComputedStyle(el).lineHeight);
        while (s > min && (el.scrollWidth > 500 || el.getBoundingClientRect().height > lh() * maxLines + 2)) { s -= 2; el.style.fontSize = s + 'px'; }
      }
    });
    const ok = await g.evaluate(([f, t]) => document.fonts.check(`700 40px "${f}"`, t), [font, title]);
    if (!ok) problems.push(`${loc} feature graphic: font not loaded`);
    const buf = await g.screenshot();
    fs.writeFileSync(`${SP}/fg2x-${loc}.png`, buf);
    await g.close();
    console.log('done', loc);
  }
  console.log('problems:', problems.length ? problems.join('\n  ') : 'none');
  await b.close();
})();
