#!/usr/bin/env node
// Renders a silicon-reader-video engine HTML file straight to a final MP4:
// headless Chromium plays the page for real (audio driving the timeline, CSS
// transitions running at real wall-clock speed) while we grab a PNG screencast
// via CDP, then ffmpeg assembles + muxes it with the real narration/BGM audio.
// This replaces "open on phone, tap record, screen-record" with a deterministic
// pipeline that never re-encodes through a phone's screen recorder.
import { chromium } from 'playwright';
import { spawn, execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

function parseArgs(argv) {
  const out = { scale: 2, countdown: 5, fps: 30, bgmVolume: 0.10, jpegQuality: 95 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    const isFlagValue = next !== undefined && !next.startsWith('--');
    out[key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = isFlagValue ? next : true;
    if (isFlagValue) i++;
  }
  return out;
}

async function findChromiumExecutable() {
  // Falls back to the pre-installed browser when the local `playwright` npm
  // version doesn't match the revision baked into the image (see repo README).
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  try {
    const entries = await fs.readdir(base);
    const rev = entries.find((e) => e.startsWith('chromium-') && !e.includes('headless'));
    if (rev) {
      const p = path.join(base, rev, 'chrome-linux', 'chrome');
      await fs.access(p);
      return p;
    }
  } catch { /* fall through to default resolution */ }
  return undefined;
}

async function ffprobeDuration(file) {
  const { stdout } = await execFileP('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file,
  ]);
  return parseFloat(stdout.trim());
}

async function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    p.stderr.on('data', (d) => { stderr += d.toString(); });
    p.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited ${code}\n${stderr.slice(-4000)}`));
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const required = ['html', 'audio', 'srt', 'out'];
  for (const r of required) {
    if (!args[r]) {
      console.error(`Missing --${r}. Usage: render.mjs --html a.html --audio narration.mp3 --srt captions.srt [--bgm bgm.mp3] --out final.mp4 [--scale 2] [--countdown 5] [--fps 30] [--bgm-volume 0.10]`);
      process.exit(1);
    }
  }

  const htmlPath = path.resolve(args.html);
  const audioPath = path.resolve(args.audio);
  const srtPath = path.resolve(args.srt);
  const bgmPath = args.bgm ? path.resolve(args.bgm) : null;
  const outPath = path.resolve(args.out);
  const scale = parseFloat(args.scale);
  const countdown = parseFloat(args.countdown);
  const fps = parseInt(args.fps, 10);
  const bgmVolume = parseFloat(args.bgmVolume);

  const FRAME_W = Math.round(600 * scale);
  const FRAME_H = Math.round(800 * scale);
  const CTRL_CLEARANCE = 72; // matches applyDynamicScale()'s (vh-72)/800 divisor in the skill's HTML
  const VIEWPORT = { width: FRAME_W, height: FRAME_H + CTRL_CLEARANCE };

  const narrationDuration = await ffprobeDuration(audioPath);
  const maxWaitMs = (countdown + narrationDuration + 15) * 1000; // generous safety timeout

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'silicon-video-'));
  const framesDir = path.join(workDir, 'frames');
  await fs.mkdir(framesDir);

  console.log(`[render] work dir: ${workDir}`);
  console.log(`[render] frame size: ${FRAME_W}x${FRAME_H} (viewport ${VIEWPORT.width}x${VIEWPORT.height})`);
  console.log(`[render] narration duration: ${narrationDuration.toFixed(2)}s`);

  const executablePath = await findChromiumExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });

  page.on('console', (msg) => console.log('[page]', msg.text()));
  page.on('pageerror', (err) => console.log('[page error]', err.message));

  await page.goto(pathToFileURL(htmlPath).href);
  await page.waitForLoadState('networkidle');

  // Attach the real files to the skill's standard control-panel inputs — this
  // fires the same native `change` events the page's own JS already listens
  // for, so the generated HTML needs zero modification.
  await page.locator('#inp-audio').setInputFiles(audioPath);
  await page.locator('#inp-srt').setInputFiles(srtPath);
  if (bgmPath) await page.locator('#inp-bgm').setInputFiles(bgmPath);

  await page.waitForFunction(() => {
    const btn = document.getElementById('start-btn');
    return btn && !btn.disabled;
  }, { timeout: 15000 });

  const cdp = await page.context().newCDPSession(page);
  const frameMeta = [];
  let frameSeq = 0;
  let screencastActive = false;

  cdp.on('Page.screencastFrame', async ({ data, sessionId, metadata }) => {
    const seq = frameSeq++;
    const filePath = path.join(framesDir, `f_${String(seq).padStart(6, '0')}.jpg`);
    await fs.writeFile(filePath, Buffer.from(data, 'base64'));
    frameMeta.push({ file: filePath, ts: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });

  async function startCapture() {
    screencastActive = true;
    // maxWidth/maxHeight must match the viewport's own aspect ratio exactly —
    // CDP scales-to-fit preserving aspect ratio, so passing the frame's 3:4
    // target size here (a different ratio than the viewport) silently
    // downscales/crops the wrong way. Capture at native viewport size and
    // let ffmpeg do the 3:4 crop afterward instead.
    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: args.jpegQuality,
      maxWidth: VIEWPORT.width,
      maxHeight: VIEWPORT.height,
      everyNthFrame: 1,
    });
  }

  async function stopCapture() {
    if (!screencastActive) return;
    screencastActive = false;
    await cdp.send('Page.stopScreencast');
  }

  // The skill's control panel is guaranteed (per SKILL.md) to hide on
  // playback start and restore on audio `ended` — that documented contract is
  // our sync signal, so we never depend on undocumented internal JS variable
  // names that could change between generations.
  const ctrlDisplay = () => page.$eval('#ctrl', (el) => getComputedStyle(el).display);

  await page.click('#start-btn');
  await page.waitForFunction(() => {
    const el = document.getElementById('ctrl');
    return el && getComputedStyle(el).display === 'none';
  }, { timeout: 10000 });

  await startCapture();
  console.log('[render] capture started (countdown + playback in progress)...');

  const start = Date.now();
  let ended = false;
  while (Date.now() - start < maxWaitMs) {
    if ((await ctrlDisplay()) === 'flex') { ended = true; break; }
    await page.waitForTimeout(100);
  }
  if (!ended) console.warn('[render] WARNING: did not observe playback-end signal before timeout, stopping anyway');

  // Small tail buffer so the last subtitle/animation frame isn't clipped.
  await page.waitForTimeout(400);
  await stopCapture();

  // The nominal --countdown value assumes the in-page setInterval countdown takes
  // exactly that many real seconds before beginPlayback() fires. Under screencast
  // load, JS timers can drift a bit, so trimming by the fixed nominal value can
  // leave (or cut) a sliver of the countdown frame — audibly desyncing the first
  // moment of narration from the frame/subtitle that's supposed to match it.
  // If the HTML stamps window.__playbackStartEpoch (same wall-clock domain as the
  // CDP screencast frame timestamps), use that to compute the real elapsed offset
  // instead of trusting the nominal countdown.
  let trimSeconds = countdown;
  try {
    const playbackStartEpoch = await page.evaluate(() => window.__playbackStartEpoch || null);
    if (playbackStartEpoch && frameMeta.length) {
      const measured = playbackStartEpoch - frameMeta[0].ts;
      if (measured > 0 && measured < countdown + 3) {
        console.log(`[render] measured countdown: ${measured.toFixed(3)}s (nominal --countdown was ${countdown}s)`);
        trimSeconds = measured;
      } else {
        console.warn(`[render] measured countdown offset (${measured.toFixed(3)}s) looked implausible vs --countdown ${countdown}s; falling back to nominal value`);
      }
    }
  } catch { /* HTML predates the beacon — fall back to nominal --countdown */ }

  await browser.close();

  console.log(`[render] captured ${frameMeta.length} frames`);
  if (frameMeta.length < 2) throw new Error('Captured too few frames — check the HTML/control IDs match the skill template.');

  // Build a variable-frame-rate concat list from real CDP timestamps, then
  // resample to a constant frame rate for a normal, editor-friendly MP4.
  const t0 = frameMeta[0].ts;
  const concatPath = path.join(workDir, 'frames.txt');
  let concat = '';
  for (let i = 0; i < frameMeta.length; i++) {
    const dur = i < frameMeta.length - 1
      ? Math.max(frameMeta[i + 1].ts - frameMeta[i].ts, 1 / 120)
      : 1 / fps;
    concat += `file '${frameMeta[i].file}'\nduration ${dur.toFixed(6)}\n`;
  }
  concat += `file '${frameMeta[frameMeta.length - 1].file}'\n`;
  await fs.writeFile(concatPath, concat);

  // Confirm the actual captured frame size before cropping — CDP screencast
  // is expected to match VIEWPORT exactly since maxWidth/maxHeight share its
  // aspect ratio, but we verify rather than assume.
  const { stdout: dims } = await execFileP('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height', '-of', 'csv=p=0:s=x',
    frameMeta[0].file,
  ]);
  const [capturedW, capturedH] = dims.trim().split('x').map(Number);
  if (capturedW !== VIEWPORT.width || capturedH !== VIEWPORT.height) {
    console.warn(`[render] WARNING: captured frame size ${capturedW}x${capturedH} != viewport ${VIEWPORT.width}x${VIEWPORT.height}`);
  }

  const rawVideo = path.join(workDir, 'raw_video.mp4');
  await run('ffmpeg', [
    '-y', '-f', 'concat', '-safe', '0', '-i', concatPath,
    '-vf', `crop=${FRAME_W}:${FRAME_H}:0:0:exact=1,fps=${fps}`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    rawVideo,
  ]);

  const trimmedVideo = path.join(workDir, 'trimmed_video.mp4');
  await run('ffmpeg', ['-y', '-ss', String(trimSeconds), '-i', rawVideo, '-c', 'copy', trimmedVideo]);

  let audioForMux = audioPath;
  if (bgmPath) {
    audioForMux = path.join(workDir, 'mixed_audio.m4a');
    await run('ffmpeg', [
      '-y', '-i', audioPath, '-i', bgmPath,
      '-filter_complex',
      `[1:a]volume=${bgmVolume}[bgm];[0:a][bgm]amix=inputs=2:duration=first:dropout_transition=2:normalize=0[aout]`,
      '-map', '[aout]', '-c:a', 'aac', '-b:a', '192k', audioForMux,
    ]);
  }

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await run('ffmpeg', [
    '-y', '-i', trimmedVideo, '-i', audioForMux,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-shortest', '-movflags', '+faststart',
    outPath,
  ]);

  console.log(`[render] done -> ${outPath}`);
  await fs.rm(workDir, { recursive: true, force: true });
}

main().catch((err) => {
  console.error('[render] FAILED:', err);
  process.exit(1);
});
