import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {EventEmitter} from 'node:events';
import {consoleGuard} from './harness.js';

test('QA-01 production content matches the audit baseline plus explicitly authorized fixes',()=>{
  const baseline=JSON.parse(fs.readFileSync('docs/qa/production-baseline.json','utf8'));
  const fixes=JSON.parse(fs.readFileSync('docs/qa/authorized-fixes.json','utf8'));
  assert.deepEqual(Object.keys(fixes).sort(),["integrations/skill/openmeeting/SKILL.md","integrations/skill/openmeeting/agents/openai.yaml","installer/audio.ps1","installer/desktop.js","installer/launch.vbs","installer/manage.js","installer/stop-desktop.ps1","installer/update.js","installer/update.ps1","installer/windows.iss","package-lock.json","package.json","integrations/claude-code/.claude-plugin/plugin.json","integrations/claude-code/skills/meet/SKILL.md.tmpl","scripts/build-windows.js","scripts/install-plugin.js","scripts/install-video-runtime.ps1","scripts/install.js","scripts/test-windows-installer.js","scripts/video-worker.py","src/agent-summary.js","src/audio-settings.js","src/audio/multi-track-writer.js","src/chrome.js","src/cli.js","src/config.js","src/device-policy.js","src/highlights.js","src/live-server.js","src/live/app.js","src/live/emerald.css","src/live/i18n.js","src/live/index.html","src/live/locales.js","src/live/mail.js","src/live/meeting-preferences.js","src/live/microphone.js","src/live/note-sources.js","src/live/style.css","src/live/theme.js","src/live/video.js","src/live/workspace.js","src/mail-draft.js","src/meet/account.js","src/meet/failure-guidance.js","src/meet/incall.js","src/meet/join.js","src/meet/login.js","src/meet/selectors.js","src/meet/ui-language.js","src/meeting-preferences.js","src/microphone.js","src/page/audio-capture.js","src/page/snapshot.js","src/session.js","src/setup-audio.js","src/stt.js","src/summary-items.js","src/teams-browser.js","src/teams-captions.js","src/teams-recording.js","src/url.js","src/video-recording.js","src/worker.js","src/workspace-actions.js","src/workspace-data.js","stt/live.py","stt/setup_live.py","stt/transcribe.py","stt/windows_audio.py"].sort());
  for(const [file,hash] of Object.entries({...baseline,...fixes}))assert.equal(createHash('sha256').update(fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n'),'utf8').digest('hex'),hash,file);
});
test('QA-01 authored browser tests contain no hard sleeps CSS-class or XPath locator calls',()=>{
  for(const file of ['harness.js','frontend.test.js','e2e.test.js','meet-login.test.js','meet-account.test.js','agent-summary.test.js','sidebar.test.js','record-flow.test.js','language-presets.test.js','workspace.test.js','live-translation.test.js','highlights.test.js','visual-audit.test.js','capture-reference.mjs','capture-emerald.mjs','emerald.test.js','theme.test.js','i18n.test.js','i18n-layout.test.js','mail-draft.test.js','locale-geometry.test.js','search-highlights.test.js','transcript-scroll.test.js','decision-source.test.js','action-columns.test.js','banner-assets.test.js','smart-follow.test.js','video.test.js','highlight-toolbar.test.js','source-picker.test.js','audio-gain.test.js','meeting-preferences.test.js','meeting-language-platforms.test.js','meeting-panel.test.js']) {
    const source=fs.readFileSync(path.join('test/qa',file),'utf8');
    assert.doesNotMatch(source,/\bwaitForTimeout\s*\(|\bsleep\s*\(|\bsetTimeout\s*\(/,file);
    assert.doesNotMatch(source,/\.locator\s*\(|xpath=|querySelector\s*\(/,file);
  }
});
test('QA-01 shared guard fails on both console errors and uncaught page exceptions',()=>{
  for(const type of ['pageerror','console']) {
    const page=new EventEmitter(),guard=consoleGuard(page);guard.assertClean();
    page.emit(type,type==='pageerror'?new Error('uncaught QA probe'):{type:()=> 'error',text:()=> 'framework error',location:()=>({})});
    assert.throws(()=>guard.assertClean(),error=>{
      assert.equal(error.code,'ERR_ASSERTION');
      assert.deepEqual(error.actual,guard.errors);
      assert.deepEqual(error.expected,[]);
      return true;
    });
    assert.equal(guard.errors.length,1);
    assert.equal(guard.errors[0].kind,type==='console'?'console.error':'pageerror');
    assert.match(guard.errors[0].text,type==='console'?/framework error/:/uncaught QA probe/);
  }
});
