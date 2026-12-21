// 各言語のタイトル画面と「あそびかた」画面を撮る（1080x1920、UI の小さなボタン類は隠す）
const { chromium } = require('playwright');
const OUT = process.argv[2];
const CODES = ['ja','en','es','pt','de','fr','it','ko','zh-TW','id','ru','vi','tr','th','ar'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lang of CODES) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(`http://localhost:8123/?lang=${lang}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1000);
    await p.addStyleTag({ content: '.ov { transition: none !important; } #hud, #pauseBtn, #mute, #lang, #legal, #storeLink, #storeNote { display: none !important; }' });
    // 3 本の線香花火が燃えている場面まで進める
    await p.evaluate(() => { window.__senkoPaused = true; const S = window.__senko;
      for (let i = 0; i < 60 * 20; i++) { S.step(1 / 60, true);
        const st = S.state.slots.filter(Boolean);
        if (i > 300 && st.filter(s => s.state === 'burn' && ['botan', 'matsuba', 'yanagi'].includes(s.ph)).length >= 2) break; }
      S.step(0); });
    await p.screenshot({ path: `${OUT}/5-title-${lang}.png` });
    await p.evaluate(() => { for (const id of ['title', 'howto', 'pause', 'cont', 'over']) document.getElementById(id).classList.toggle('hidden', id !== 'howto'); document.body.dataset.screen = 'howto'; });
    await p.waitForTimeout(200);
    await p.screenshot({ path: `${OUT}/6-howto-${lang}.png` });
    await ctx.close();
    console.log('done', lang);
  }
  await b.close();
})();
