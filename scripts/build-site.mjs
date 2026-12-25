// Assembles the static GitHub Pages output in _site/.
// Source pages live in site/; media that already lives in docs/ is copied at build time
// so the repository does not store duplicate binaries.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'site');
const out = path.join(root, '_site');

const copies = [
  ['docs/media/open-meeting-agent-intro-en.mp4', 'assets/media/open-meeting-agent-intro-en.mp4'],
  ['docs/media/open-meeting-agent-intro-zh-TW.mp4', 'assets/media/open-meeting-agent-intro-zh-TW.mp4'],
  ['src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-en.mp4', 'assets/media/open-meeting-agent-tutorial-en.mp4'],
  ['src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-en.jpg', 'assets/media/open-meeting-agent-tutorial-en.jpg'],
  ['src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-zh-TW.mp4', 'assets/media/open-meeting-agent-tutorial-zh-TW.mp4'],
  ['src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-zh-TW.jpg', 'assets/media/open-meeting-agent-tutorial-zh-TW.jpg'],
  ['docs/images/open-meeting-agent-v0.3.19/workspace-en.png', 'assets/shots/workspace-en.png'],
  ['docs/images/open-meeting-agent-v0.3.19/workspace-zh-TW.png', 'assets/shots/workspace-zh-TW.png'],
  ['docs/images/duck-meeting-icon.svg', 'assets/duck-meeting-icon.svg'],
];

fs.rmSync(out, {recursive: true, force: true});
fs.cpSync(src, out, {recursive: true});
for (const [from, to] of copies) {
  const target = path.join(out, to);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.copyFileSync(path.join(root, from), target);
}
// GitHub Pages serves files as-is; this keeps any underscore-prefixed paths intact.
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log(`Built ${path.relative(root, out)} with ${copies.length} copied assets.`);
