import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function parseArgs() {
  const args = process.argv.slice(2);
  let target = '03_reference_solution';
  let seed = 20261227;
  let strict = false;
  let reportPath = path.join(ROOT, '04_tests/req_coverage.json');
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--target' && args[i + 1]) target = args[++i];
    else if (args[i] === '--seed' && args[i + 1]) seed = Number(args[++i]);
    else if (args[i] === '--strict') strict = true;
    else if (args[i] === '--report' && args[i + 1]) reportPath = path.resolve(ROOT, args[++i]);
  }
  return { target, seed, strict, reportPath };
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server timeout at ${url}`);
}

async function steerAndFightUntil(page, stopPred, opts = {}) {
  const maxMs = opts.maxMs || 26000;
  const allowSuper = opts.allowSuper !== false;
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    const st = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    if (stopPred(st)) return st;
    if (st.phase !== 'playing') return st;

    if (allowSuper && st.energy >= 100 && st.enemies.length > 0) {
      await page.keyboard.press('KeyL');
      await page.waitForTimeout(120);
      continue;
    }

    if (st.enemies.length === 0) {
      await page.waitForTimeout(140);
      continue;
    }

    // Pick closest enemy
    const target = [...st.enemies].sort(
      (a, b) => Math.hypot(a.x - st.playerX, a.z - st.playerZ) - Math.hypot(b.x - st.playerX, b.z - st.playerZ)
    )[0];

    const dx = target.x - st.playerX;
    const dz = target.z - st.playerZ;
    const reach = target.kind === 'train_boss' ? 2.15 : 1.75;

    const holdKeys = [];
    if (Math.abs(dx) > reach * 0.72) holdKeys.push(dx > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(dz) > 0.48) holdKeys.push(dz > 0 ? 'KeyS' : 'KeyW');

    for (const k of holdKeys) await page.keyboard.down(k);
    if (holdKeys.length > 0) await page.waitForTimeout(95);
    for (const k of holdKeys) await page.keyboard.up(k);

    // Face enemy cleanly before strike
    if (Math.abs(dx) > 0.1) {
      const faceKey = dx > 0 ? 'KeyD' : 'KeyA';
      await page.keyboard.down(faceKey);
      await page.waitForTimeout(28);
      await page.keyboard.up(faceKey);
    }

    await page.keyboard.press(target.hp > 30 ? 'KeyU' : 'KeyJ');
    await page.waitForTimeout(90);
    await page.keyboard.press('KeyJ');
    await page.waitForTimeout(95);
  }
  return page.evaluate(() => window.__GAME_DEBUG__.getState());
}

async function run() {
  const { target, seed, strict, reportPath } = parseArgs();
  const targetDir = path.join(ROOT, target);
  const port = target.includes('starter') ? 4197 : 4196;
  const baseUrl = `http://127.0.0.1:${port}/?seed=${seed}`;

  const srv = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: targetDir,
    stdio: 'ignore',
  });

  const consoleErrors = [];
  const pageErrors = [];
  const checks = [];
  const record = (id, pass, detail) => {
    checks.push({ id, pass: Boolean(pass), detail });
    if (!pass) throw new Error(`[${id}] FAILED: ${detail}`);
  };

  let browser;
  try {
    await waitForServer(baseUrl);
    const launchArgs = [
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ];
    try {
      browser = await chromium.launch({ headless: true, args: launchArgs });
    } catch (launchErr) {
      const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      if (fs.existsSync(macChrome)) {
        browser = await chromium.launch({ headless: true, executablePath: macChrome, args: launchArgs });
      } else {
        throw launchErr;
      }
    }
    const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => {
      const dbg = window.__GAME_DEBUG__;
      return dbg && dbg.getState().frameCount >= 4;
    }, { timeout: 15000 });

    const s0 = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    record('BOOT', s0.phase === 'playing' && s0.wave === 1 && s0.enemies.length === 3, `phase=${s0.phase} wave=${s0.wave} enemies=${s0.enemies.length}`);

    // REQ-01: Movement + Slide i-frames + Light/Heavy strike
    await page.keyboard.down('KeyD');
    const moveStart = Date.now();
    let sMove = s0;
    while (Date.now() - moveStart < 2500) {
      await page.waitForTimeout(80);
      sMove = await page.evaluate(() => window.__GAME_DEBUG__.getState());
      if (sMove.playerX > s0.playerX + 0.55) break;
    }
    await page.keyboard.up('KeyD');
    record('REQ-01-MOVE', sMove.playerX > s0.playerX + 0.35, `playerX ${s0.playerX} -> ${sMove.playerX}`);

    await page.keyboard.press('KeyK');
    await page.waitForTimeout(60);
    const sSlide = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    record('REQ-01-SLIDE', sSlide.playerState === 'slide' && sSlide.isInvincible === true, `mode=${sSlide.playerState} inv=${sSlide.isInvincible}`);
    await page.waitForTimeout(380);

    // Strike first enemy
    const hpSumBefore = sMove.enemies.reduce((a, b) => a + b.hp, 0);
    const afterStrike = await steerAndFightUntil(
      page,
      (st) => st.enemies.reduce((a, b) => a + b.hp, 0) < hpSumBefore && st.energy > 0,
      { maxMs: 7000, allowSuper: false }
    );
    const hpSumAfter = afterStrike.enemies.reduce((a, b) => a + b.hp, 0);
    record('REQ-01-STRIKE', hpSumAfter < hpSumBefore && afterStrike.energy > 0, `hpSum ${hpSumBefore}->${hpSumAfter} energy=${afterStrike.energy}`);

    if (target === '03_reference_solution') {
      await page.screenshot({ path: path.join(ROOT, 'docs/screenshots/01_wave1_combat.png') });
    }

    // REQ-02: Clear Wave 1 -> Wave 2 unlock
    const sWave2 = await steerAndFightUntil(page, (st) => st.wave >= 2 && st.enemies.length >= 3, { maxMs: 18000, allowSuper: false });
    record('REQ-02-WAVE2', sWave2.wave >= 2 && sWave2.kills >= 3, `wave=${sWave2.wave} kills=${sWave2.kills}`);

    // Charge Super to 100 and trigger OVERDRIVE Super
    const sCharged = await steerAndFightUntil(page, (st) => st.energy >= 100 || st.wave >= 3, { maxMs: 18000, allowSuper: false });
    if (sCharged.energy >= 100 && sCharged.enemies.length > 0) {
      await page.keyboard.press('KeyL');
      await page.waitForTimeout(80);
      const sSuper = await page.evaluate(() => window.__GAME_DEBUG__.getState());
      record(
        'REQ-03-SUPER-LOCK',
        sSuper.energy === 0 && sSuper.superUsedCount >= 1 && sSuper.isInvincible === true && sSuper.superInterruptedCount === 0,
        `energy=${sSuper.energy} used=${sSuper.superUsedCount} inv=${sSuper.isInvincible} interrupted=${sSuper.superInterruptedCount}`
      );
    }

    // Advance to Wave 3 Train Boss
    const sBoss = await steerAndFightUntil(page, (st) => st.wave === 3 && st.enemies.some((e) => e.kind === 'train_boss'), { maxMs: 22000 });
    record('REQ-02-BOSS-SPAWN', sBoss.wave === 3 && sBoss.bossHp > 0, `wave=${sBoss.wave} bossHp=${sBoss.bossHp}`);

    if (target === '03_reference_solution') {
      await page.screenshot({ path: path.join(ROOT, 'docs/screenshots/02_boss_super.png') });
    }

    // REQ-04a: Defeat Train Boss -> VICTORY
    const sVic = await steerAndFightUntil(page, (st) => st.phase === 'victory', { maxMs: 45000 });
    record('REQ-04-VICTORY', sVic.phase === 'victory' && sVic.bossHp === 0 && sVic.playerHp > 0, `phase=${sVic.phase} bossHp=${sVic.bossHp} score=${sVic.score}`);

    if (target === '03_reference_solution') {
      await page.screenshot({ path: path.join(ROOT, 'docs/screenshots/03_victory_overlay.png') });
    }

    // REQ-05a: Restart clears full state cleanly
    await page.click('#btn-overlay-restart');
    await page.waitForTimeout(250);
    const sRestart1 = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    record(
      'REQ-05-RESTART-1',
      sRestart1.phase === 'playing' && sRestart1.wave === 1 && sRestart1.playerHp === 120 && sRestart1.energy === 0 && sRestart1.kills === 0 && sRestart1.score === 0 && sRestart1.superUsedCount === 0,
      JSON.stringify({ phase: sRestart1.phase, wave: sRestart1.wave, hp: sRestart1.playerHp, energy: sRestart1.energy, kills: sRestart1.kills })
    );

    // REQ-04b: Stand beside Wave 1 mobs until DEFEAT triggers
    const startDef = Date.now();
    let sDef = sRestart1;
    while (Date.now() - startDef < 45000 && sDef.phase === 'playing') {
      const targetMob = sDef.enemies[0];
      if (targetMob) {
        const dx = targetMob.x - sDef.playerX;
        const dz = targetMob.z - sDef.playerZ;
        if (Math.abs(dx) > 0.75) {
          const k = dx > 0 ? 'KeyD' : 'KeyA';
          await page.keyboard.down(k);
          await page.waitForTimeout(80);
          await page.keyboard.up(k);
        }
        if (Math.abs(dz) > 0.35) {
          const k = dz > 0 ? 'KeyS' : 'KeyW';
          await page.keyboard.down(k);
          await page.waitForTimeout(60);
          await page.keyboard.up(k);
        }
      }
      await page.waitForTimeout(160);
      sDef = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    }
    record('REQ-04-DEFEAT', sDef.phase === 'defeat' && sDef.playerHp === 0, `phase=${sDef.phase} playerHp=${sDef.playerHp}`);

    if (target === '03_reference_solution') {
      await page.screenshot({ path: path.join(ROOT, 'docs/screenshots/04_defeat_overlay.png') });
    }

    // REQ-05b: Zero console/page errors and second restart sanity
    await page.click('#btn-overlay-restart');
    await page.waitForTimeout(220);
    const sRestart2 = await page.evaluate(() => window.__GAME_DEBUG__.getState());
    record(
      'REQ-05-ZERO-ERRORS',
      consoleErrors.length === 0 && pageErrors.length === 0 && sRestart2.phase === 'playing' && sRestart2.activeEntityCount === 4,
      `consoleErr=${consoleErrors.length}(${consoleErrors.join('; ')}) pageErr=${pageErrors.length} entities=${sRestart2.activeEntityCount}`
    );

    const report = {
      target,
      seed,
      allPassed: checks.every((c) => c.pass),
      checks,
      consoleErrors,
      pageErrors,
      glBackend: s0.glBackend,
      checkedAt: new Date().toISOString(),
    };
    if (target === '03_reference_solution' || strict) {
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    }
    console.log(JSON.stringify(report, null, 2));
  } catch (err) {
    console.error('E2E FAILURE:', err.message);
    if (strict) process.exitCode = 1;
    else process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    srv.kill('SIGTERM');
  }
}

run();
