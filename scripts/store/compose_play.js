// docs/store/play/<locale>/screenshots/1.jpg〜6.jpg（各言語のゲーム画面＋ASO の見出し）
const { chromium } = require('playwright');
const fs = require('fs');
const SP = process.argv[2], OUT = process.argv[3];
const CAP = JSON.parse(fs.readFileSync(SP + '/captions_play.json', 'utf8'));
const GAME = { 'ja-JP': 'ja', 'en-US': 'en', 'es-419': 'es', 'pt-BR': 'pt', 'de-DE': 'de', 'fr-FR': 'fr', 'it-IT': 'it', 'ko-KR': 'ko', 'zh-TW': 'zh-TW', id: 'id', 'ru-RU': 'ru', vi: 'vi', 'tr-TR': 'tr', th: 'th', ar: 'ar' };
const FONT = { 'ja-JP': 'Noto Serif JP', 'ko-KR': 'Noto Serif KR', 'zh-TW': 'Noto Serif TC', th: 'Noto Serif Thai', ar: 'Noto Naskh Arabic' };
const FONTS_CSS = 'https://fonts.googleapis.com/css2?family=Noto+Serif:wght@700&family=Noto+Serif+JP:wght@700&family=Noto+Serif+KR:wght@700&family=Noto+Serif+TC:wght@700&family=Noto+Serif+Thai:wght@700&family=Noto+Naskh+Arabic:wght@700&display=block';
(async () => {
  const b = await chromium.launch();
  const problems = [];
  const locs = Object.keys(CAP).filter(l => !process.env.LOCS || process.env.LOCS.split(',').includes(l));
  for (const loc of locs) {
    const g = GAME[loc], rtl = loc === 'ar', font = FONT[loc] || 'Noto Serif';
    const shots = ['1-sparkler', '2-drop', '3-catch', '4-more', `5-title-${g}`, `6-howto-${g}`];
    const dir = `${OUT}/${loc}/screenshots`;
    fs.mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
    for (let i = 0; i < shots.length; i++) {
      const text = CAP[loc][i], first = i === 0, framed = i === 5;
      const size = first ? (['ja-JP', 'zh-TW', 'ko-KR'].includes(loc) ? 104 : 92) : (['ja-JP', 'zh-TW', 'ko-KR'].includes(loc) ? 76 : 70);
      await p.setContent(`<!doctype html><html dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><link href="${FONTS_CSS}" rel="stylesheet">
        <style>
          html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #05060d; }
          .bg { position: absolute; inset: 0; background: url(http://localhost:8124/${shots[i]}.png) center / 1080px 1920px no-repeat; }
          .frame { position: absolute; left: 50%; top: 470px; width: 760px; height: 1351px; transform: translateX(-50%); border-radius: 44px; overflow: hidden;
            background: url(http://localhost:8124/${shots[i]}.png) center / cover no-repeat; box-shadow: 0 0 0 6px rgba(244,230,200,.22), 0 30px 90px rgba(0,0,0,.7), 0 0 120px rgba(255,120,40,.18); }
          .band { position: absolute; left: 0; right: 0; top: 0; padding: ${first ? 140 : 120}px 64px ${framed ? 60 : 200}px; text-align: center;
            background: ${framed ? 'none' : 'linear-gradient(180deg, rgba(5,6,13,.94) 0%, rgba(5,6,13,.8) 55%, rgba(5,6,13,0) 100%)'}; }
          .cap { font-family: '${font}', serif; font-weight: 700; font-size: ${size}px; line-height: 1.3; color: #fff1d6; white-space: pre-line;
            text-shadow: 0 0 30px rgba(255,140,50,.9), 0 0 80px rgba(255,90,20,.5); word-break: ${['ja-JP', 'zh-TW'].includes(loc) ? 'normal' : 'keep-all'}; overflow-wrap: anywhere; }
        </style></head><body>${framed ? '<div class="bg" style="filter: blur(24px) brightness(.45); transform: scale(1.1)"></div><div class="frame"></div>' : '<div class="bg"></div>'}
        <div class="band"><div class="cap" id="cap"></div></div></body></html>`, { waitUntil: 'networkidle' });
      await p.evaluate((t) => { document.getElementById('cap').textContent = t; }, text);
      await p.evaluate(async ([f, t]) => { await document.fonts.load(`700 70px "${f}"`, t); await document.fonts.ready; }, [font, text]);
      if (!(await p.evaluate(([f, t]) => document.fonts.check(`700 70px "${f}"`, t), [font, text]))) problems.push(`${loc} ${i + 1}: font`);
      const bottom = await p.evaluate(() => document.getElementById('cap').getBoundingClientRect().bottom);
      if (bottom > (framed ? 450 : (i === 4 ? 520 : 560))) problems.push(`${loc} ${i + 1}: caption too tall (${Math.round(bottom)})`);
      await p.screenshot({ path: `${dir}/${i + 1}.jpg`, type: 'jpeg', quality: 92 });
    }
    await p.close();
    fs.copyFileSync(`/home/user/senko/fastlane/metadata/android/${loc}/images/featureGraphic.png`, `${OUT}/${loc}/feature-graphic.png`);
    console.log('done', loc);
  }
  console.log('problems:', problems.length ? '\n  ' + problems.join('\n  ') : 'none');
  await b.close();
})();
