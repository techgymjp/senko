// 文字を入れる前のゲーム画面を撮る（1080x1920）
const { chromium } = require('playwright');
const OUT = process.argv[2];
const HIDE = `.shot #hud, .shot #pauseBtn, .shot #mute, .shot #lang, .shot #legal, .shot #storeLink, .shot #storeNote { display: none !important; } .shot .ov { transition: none !important; }`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async (lang) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: lang === 'ja' ? 'ja-JP' : 'en-US' });
    const p = await ctx.newPage();
    p.on('pageerror', e => console.log('ERR', e.message));
    await p.goto(`http://localhost:8123/?lang=${lang}`, { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(1500);
    await p.addStyleTag({ content: HIDE });
    await p.evaluate(() => document.body.classList.add('shot'));
    return [ctx, p];
  };
  // タイトル画面（日本語・英語）
  for (const lang of ['ja', 'en']) {
    const [ctx, p] = await open(lang);
    await p.evaluate(() => { window.__senkoPaused = true; window.__senko.step(7, true); window.__senko.step(0); });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/5-title-${lang}.png` });
    await ctx.close();
  }
  // プレイ中の画面（文字がないので言語によらない）
  const [ctx, p] = await open('en');
  await p.evaluate(() => { window.__senkoPaused = true; window.__senko.startGame(); const S = window.__senko;
    let t = 0; while (t < 40) { S.step(1 / 60, true); t += 1 / 60; for (const s of S.state.slots) if (s && s.state === 'fall' && s.y > 430) S.tap(s.x, s.y); } });
  const find = (cond) => p.evaluate((cond) => { const S = window.__senko; let since = 99; const f = new Function('st', 'since', 'return ' + cond);
    for (let i = 0; i < 60 * 120; i++) {
      S.step(1 / 60, true); since += 1 / 60;
      const st = S.state.slots.filter(Boolean);
      for (const s of st) if (s.state === 'fall' && s.y > 430) { S.tap(s.x, s.y); since = 0; }
      if (f(st, since)) { S.step(0); return 'found ' + i; }
    }
    S.step(0); return 'timeout'; }, cond);
  const lit = "st.filter(s => s.state === 'burn' && ['botan','matsuba','yanagi'].includes(s.ph)).length";
  console.log('1', await find(`st.filter(s => s.state === 'burn' && (s.ph === 'matsuba' || s.ph === 'yanagi') && s.k > 0.25 && s.k < 0.8).length >= 2 && ${lit} >= 3 && since > 1.4 && !st.some(s => s.state === 'fall')`));
  await p.screenshot({ path: `${OUT}/1-sparkler.png` });
  // 2. 落ちている途中（ほかの火玉は取りながら、直前に取っていない場面）
  let fi = null;
  for (let tries = 0; tries < 8 && !fi; tries++) {
    fi = await p.evaluate(() => { const S = window.__senko; let y0 = null, idx = -1, since = 99;
      for (let i = 0; i < 60 * 30; i++) {
        S.step(1 / 60, true); since += 1 / 60;
        const sl = S.state.slots;
        sl.forEach((s, j) => { if (s && s.state === 'fall' && j !== idx && s.y > 430) { S.tap(s.x, s.y); since = 0; } });
        if (idx < 0) { idx = sl.findIndex(s => s && s.state === 'fall' && s.y < 330); if (idx >= 0) y0 = sl[idx].y; continue; }
        const s = sl[idx];
        if (!s || s.state !== 'fall') { idx = -1; continue; }
        if (s.y - y0 > 120 && since > 1.4 && sl.filter(x => x && x.state === 'burn').length >= 2) { S.step(0); return { idx }; }
        if (s.y > 430) { S.tap(s.x, s.y); idx = -1; since = 0; }
      }
      return null; });
  }
  console.log('2', fi);
  await p.screenshot({ path: `${OUT}/2-drop.png` });
  // 3. その火玉を空中でキャッチ
  const caught = await p.evaluate((f) => { const S = window.__senko; const s = S.state.slots[f.idx]; const before = S.state.score; S.tap(s.x, s.y); S.step(0.16); return S.state.score > before; }, fi);
  console.log('3 caught', caught);
  await p.screenshot({ path: `${OUT}/3-catch.png` });
  // 4. 後半、たくさん燃えていて 1 つ落ちている
  await p.evaluate(() => { const S = window.__senko; let t = 0; while (t < 30) { S.step(1 / 60, true); t += 1 / 60; for (const s of S.state.slots) if (s && s.state === 'fall' && s.y > 430) S.tap(s.x, s.y); } });
  console.log('4', await find(`${lit} >= 3 && st.filter(s => s.state === 'burn').length >= 4 && since > 1.4 && !st.some(s => s.state === 'fall')`));
  await p.screenshot({ path: `${OUT}/4-more.png` });
  console.log('lives', await p.evaluate(() => window.__senko.state.lives));
  await ctx.close();
  await b.close();
})();
