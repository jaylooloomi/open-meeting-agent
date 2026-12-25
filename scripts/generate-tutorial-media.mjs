// Builds the English and Traditional Chinese tutorial videos and their posters.
//
//   uv venv test/.tmp/tutorial-media/venv && uv pip install --python test/.tmp/tutorial-media/venv edge-tts
//   node scripts/generate-tutorial-media.mjs            everything
//   node scripts/generate-tutorial-media.mjs --reuse    keep existing voice files and interface captures
//   node scripts/generate-tutorial-media.mjs --reuse --stills=3   only PNG stills, one every 3 seconds
//
// Needs Chrome and ffmpeg. The text and narration live in scripts/tutorial/script.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const work = path.join(root, 'test/.tmp/tutorial-media');
// The workspace player, both READMEs and the website all use these files.
const media = path.join(root, 'src/workspace/web/assets/tutorial');
const script = JSON.parse(fs.readFileSync(path.join(root, 'scripts/tutorial/script.json'), 'utf8'));
const reuse = process.argv.includes('--reuse');
const stills = Number(process.argv.find(a => a.startsWith('--stills='))?.split('=')[1] || 0);
const FPS = 30, CHUNK = 5, LEAD = 0.5, GAP = 0.35, TAIL = 0.9;
const workers = Math.max(2, Math.min(8, Math.floor(os.cpus().length / 3)));
const languages = ['en', 'zh-TW'];

function run(command, args, {input} = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {cwd: root, stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'], timeout: 180_000});
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { err += d; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(out) : reject(new Error(`${command} exited ${code}: ${err.slice(-1500)}`)));
    if (input) { child.stdin.on('error', () => {}); input(child.stdin).then(() => child.stdin.end(), e => { child.kill(); reject(e); }); }
  });
}
async function pool(items, size, task) {
  const queue = [...items];
  await Promise.all(Array.from({length: Math.min(size, queue.length)}, async (_, slot) => {
    while (queue.length) await task(queue.shift(), slot);
  }));
}

// Trims the silence around each narration line and lays the lines out on one timeline.
async function timeline(lang) {
  const wavs = path.join(work, 'wav', lang);
  fs.mkdirSync(wavs, {recursive: true});
  const lines = script.scenes.flatMap(s => s[lang].voice.map((text, i) => ({name: `${s.id}-${i}`, text})));
  const trim = 'silenceremove=start_periods=1:start_threshold=-45dB';
  await pool(lines, 8, async line => {
    const file = path.join(wavs, `${line.name}.wav`);
    await run('ffmpeg', ['-y', '-v', 'error', '-i', path.join(work, 'voice', lang, `${line.name}.mp3`), '-af', `${trim},areverse,${trim},areverse,apad=pad_dur=0.08`, '-ar', '48000', '-ac', '1', file]);
    line.file = file;
    line.seconds = Number(await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]));
  });
  let at = 0;
  const scenes = script.scenes.map(s => {
    const start = at;
    let t = LEAD;
    const cues = s[lang].voice.map((text, i) => {
      const line = lines.find(l => l.name === `${s.id}-${i}`);
      const cue = {start: t, end: t + line.seconds, text};
      line.at = start + t;
      t = cue.end + GAP;
      return cue;
    });
    const duration = Math.ceil((t - GAP + TAIL) * FPS) / FPS;
    at = start + duration;
    return {id: s.id, chapter: s.chapter, title: s[lang].title, start, duration, cues};
  });
  const chapters = script.chapters.map(c => {
    const own = scenes.filter(s => s.chapter === c.id);
    return {id: c.id, title: c[lang], start: own[0].start, end: own.at(-1).start + own.at(-1).duration};
  });
  const {boxes} = JSON.parse(fs.readFileSync(path.join(work, 'ui', lang, 'boxes.json'), 'utf8'));
  return {data: {lang, scenes, chapters, boxes, duration: at}, lines};
}

async function audio(lang, {data, lines}) {
  const file = path.join(work, `narration-${lang}.wav`);
  const delays = lines.map((l, i) => `[${i}]adelay=${Math.round(l.at * 1000)}[a${i}]`).join(';');
  await run('ffmpeg', ['-y', '-v', 'error', ...lines.flatMap(l => ['-i', l.file]), '-filter_complex',
    `${delays};${lines.map((_, i) => `[a${i}]`).join('')}amix=inputs=${lines.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,apad=whole_dur=${data.duration}[out]`,
    '-map', '[out]', '-t', String(data.duration), '-ar', '48000', file]);
  return file;
}

async function openStage(browser, data) {
  const page = await browser.newPage({viewport: {width: 1920, height: 1080}});
  page.on('pageerror', e => { throw e; });
  await page.goto(pathToFileURL(path.join(root, 'scripts/tutorial/stage.html')).href);
  await page.evaluate(([d, ui]) => window.init(d, ui), [data, pathToFileURL(path.join(work, 'ui', data.lang)).href]);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function main() {
  fs.mkdirSync(work, {recursive: true});
  if (!reuse) {
    const python = path.join(work, 'venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
    await Promise.all([
      run(python, ['scripts/tutorial/voice.py', path.join(work, 'voice')]),
      run(process.execPath, ['test/qa/capture-tutorial.mjs']),
    ]);
  }
  const plans = Object.fromEntries(await Promise.all(languages.map(async l => [l, await timeline(l)])));
  const jobs = [];
  for (const lang of languages) {
    const frames = Math.round(plans[lang].data.duration * FPS), dir = path.join(work, 'parts', lang);
    fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
    if (stills) for (let t = 1; t < plans[lang].data.duration; t += stills) jobs.push({lang, still: t, file: path.join(dir, `still-${String(Math.round(t * 10)).padStart(5, '0')}.jpg`)});
    else for (let from = 0, i = 0; from < frames; from += CHUNK * FPS, i++) jobs.push({lang, from, to: Math.min(frames, from + CHUNK * FPS), file: path.join(dir, `${String(i).padStart(3, '0')}.mp4`)});
  }
  const browsers = await Promise.all(Array.from({length: workers}, () => chromium.launch({channel: 'chrome', headless: true})));
  try {
    const pages = browsers.map(() => ({}));
    await pool(jobs, workers, async (job, slot) => {
      const page = pages[slot][job.lang] ??= await openStage(browsers[slot], plans[job.lang].data);
      const frame = async t => { await page.evaluate(x => window.setTime(x), t); return page.screenshot({type: 'jpeg', quality: stills ? 80 : 95}); };
      if (job.still) { fs.writeFileSync(job.file, await frame(job.still)); return; }
      await run('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-tune', 'animation', '-threads', '3', job.file], {input: async stdin => {
        for (let f = job.from; f < job.to; f++) if (!stdin.write(await frame(f / FPS))) await new Promise(r => stdin.once('drain', r));
      }});
    });
    if (!stills) await Promise.all(languages.map(async (lang, i) => {
      const page = await openStage(browsers[i], plans[lang].data);
      await page.evaluate(() => window.setPoster());
      await page.screenshot({type: 'jpeg', quality: 86, path: path.join(media, `open-meeting-agent-tutorial-${lang}.jpg`)});
    }));
  } finally { await Promise.all(browsers.map(b => b.close())); }

  // scripts/check-site.mjs reports website chapter buttons that no longer match these times.
  if (!stills) fs.writeFileSync(path.join(media, 'chapters.json'), JSON.stringify(Object.fromEntries(languages.map(lang =>
    [lang, plans[lang].data.chapters.map(c => ({start: Number(c.start.toFixed(1)), title: c.title}))])), null, 2) + '\n');

  await Promise.all(languages.map(async lang => {
    const {data} = plans[lang];
    if (!stills) {
      const list = path.join(work, `parts-${lang}.txt`), target = path.join(media, `open-meeting-agent-tutorial-${lang}.mp4`);
      fs.writeFileSync(list, jobs.filter(j => j.lang === lang).map(j => `file '${j.file.replaceAll('\\', '/')}'`).join('\n'));
      const sound = await audio(lang, plans[lang]);
      await run('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-i', sound, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', target]);
      console.log(`${path.relative(root, target)} ${(fs.statSync(target).size / 1048576).toFixed(1)} MB`);
    }
    console.log(`${lang}: ${data.duration.toFixed(1)}s; chapters ${data.chapters.map(c => `${c.start.toFixed(1)} ${c.title}`).join(' | ')}`);
  }));
}
await main();
