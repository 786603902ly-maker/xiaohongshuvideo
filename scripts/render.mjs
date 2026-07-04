#!/usr/bin/env node
// Renders a silicon-reader-video engine HTML file straight to a final MP4
// using a fully deterministic frame-by-frame capture: for every breakpoint
// timestamp the page reports (scene changes, subtitle cue boundaries, entry
// animation samples), we call window.__seekTo(t) to snap the page to that
// exact moment, screenshot it, and record how long that frame should be held
// for. There is no live playback, no screen recording, and no countdown —
// nothing here depends on wall-clock timing, so there is no drift to
// accumulate between the video and the narration audio (which is muxed in
// afterward from the original file, untouched).
import { chromium } from 'playwright';
import { spawn, execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

function parseArgs(argv) {
  const out = { scale: 2, fps: 30, bgmVolume: 0.10, jpegQuality: 95 };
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
      console.error(`Missing --${r}. Usage: render.mjs --html a.html --audio narration.mp3 --srt captions.srt [--bgm bgm.mp3] --out final.mp4 [--scale 2] [--fps 30] [--bgm-volume 0.10]`);
      process.exit(1);
    }
  }

  const htmlPath = path.resolve(args.html);
  const audioPath = path.resolve(args.audio);
  const srtPath = path.resolve(args.srt);
  const bgmPath = args.bgm ? path.resolve(args.bgm) : null;
  const outPath = path.resolve(args.out);
  const scale = parseFloat(args.scale);
  const fps = parseInt(args.fps, 10);
  const bgmVolume = parseFloat(args.bgmVolume);

  const FRAME_W = Math.round(600 * scale);
  const FRAME_H = Math.round(800 * scale);

  const narrationDuration = await ffprobeDuration(audioPath);
  const srtText = await fs.readFile(srtPath, 'utf8');

  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'silicon-video-'));
  const framesDir = path.join(workDir, 'frames');
  await fs.mkdir(framesDir);

  console.log(`[render] work dir: ${workDir}`);
  console.log(`[render] frame size: ${FRAME_W}x${FRAME_H}`);
  console.log(`[render] narration duration: ${narrationDuration.toFixed(2)}s`);

  const executablePath = await findChromiumExecutable();
  const browser = await chromium.launch({ headless: true, executablePath });
  const page = await browser.newPage({ viewport: { width: 600, height: 800 }, deviceScaleFactor: scale });

  page.on('console', (msg) => console.log('[page]', msg.text()));
  page.on('pageerror', (err) => console.log('[page error]', err.message));

  await page.goto(pathToFileURL(htmlPath).href);
  await page.waitForLoadState('networkidle');

  await page.evaluate((text) => window.__loadSRT(text), srtText);

  const breakpoints = await page.evaluate((dur) => window.__getBreakpoints(dur), narrationDuration);
  if (!Array.isArray(breakpoints) || breakpoints.length < 2) {
    throw new Error('window.__getBreakpoints() returned too few points — check the HTML matches the deterministic render contract (window.__seekTo / __getBreakpoints / __loadSRT).');
  }
  console.log(`[render] ${breakpoints.length} unique visual states to capture (instead of ${Math.round(narrationDuration * fps)} raw frames)`);

  const frames = [];
  const videoFrame = page.locator('#video-frame');

  for (let i = 0; i < breakpoints.length; i++) {
    const t = breakpoints[i];
    await page.evaluate((tt) => window.__seekTo(tt), t);
    const filePath = path.join(framesDir, `f_${String(i).padStart(6, '0')}.jpg`);
    await videoFrame.screenshot({ path: filePath, type: 'jpeg', quality: args.jpegQuality });
    const duration = i < breakpoints.length - 1
      ? Math.max(breakpoints[i + 1] - t, 1 / 120)
      : 1 / fps;
    frames.push({ file: filePath, duration });
    if (i % 100 === 0) console.log(`[render] captured ${i}/${breakpoints.length}`);
  }

  await browser.close();
  console.log(`[render] captured ${frames.length} unique frames`);

  const concatPath = path.join(workDir, 'frames.txt');
  let concat = '';
  for (const f of frames) {
    concat += `file '${f.file}'\nduration ${f.duration.toFixed(6)}\n`;
  }
  concat += `file '${frames[frames.length - 1].file}'\n`;
  await fs.writeFile(concatPath, concat);

  const rawVideo = path.join(workDir, 'raw_video.mp4');
  await run('ffmpeg', [
    '-y', '-f', 'concat', '-safe', '0', '-i', concatPath,
    '-vf', `fps=${fps}`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    rawVideo,
  ]);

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
    '-y', '-i', rawVideo, '-i', audioForMux,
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
