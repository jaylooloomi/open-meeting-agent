// Publishes the static site to the gh-pages branch by force-pushing a fresh single-commit history.
// Uses the local git credentials of the origin remote; no tokens are read by this script.
// Pages must be set to: Settings → Pages → Deploy from a branch → gh-pages / (root).
// Run: npm run site:deploy
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (args, opts = {}) => execFileSync('git', args, {cwd: opts.cwd ?? root, encoding: 'utf8', stdio: opts.stdio ?? ['ignore', 'pipe', 'inherit']}).trim();
const node = script => execFileSync(process.execPath, [path.join(root, script)], {cwd: root, stdio: 'inherit'});

// Build and check first so a broken site is never published.
node('scripts/build-site.mjs');
node('scripts/check-site.mjs');

const built = path.join(root, '_site');
if (!fs.existsSync(path.join(built, '.nojekyll'))) throw new Error('_site/.nojekyll is missing; refusing to deploy');

const remote = git(['remote', 'get-url', 'origin']);
let sourceSha = 'unknown';
try { sourceSha = git(['rev-parse', '--short', 'HEAD']); } catch { /* not fatal */ }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'om-gh-pages-'));
try {
  fs.cpSync(built, tmp, {recursive: true});
  git(['init', '-q', '-b', 'gh-pages'], {cwd: tmp});
  git(['add', '-A'], {cwd: tmp});
  git([
    '-c', 'user.name=site-deploy', '-c', 'user.email=site-deploy@localhost',
    'commit', '-q', '-m', `Deploy site from ${sourceSha}`,
  ], {cwd: tmp});
  console.log(`Force-pushing a single commit to ${remote} gh-pages from ${sourceSha}.`);
  execFileSync('git', ['push', '--force', remote, 'HEAD:refs/heads/gh-pages'], {cwd: tmp, stdio: 'inherit'});
  console.log('gh-pages updated. Pages serves it at https://jaylooloomi.github.io/open-meeting-agent/');
} finally {
  fs.rmSync(tmp, {recursive: true, force: true});
}
