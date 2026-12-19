import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {repository,selectRelease} from '../../installer/update.js';
test('canonical product, CLI and installer identity preserve upgrade compatibility',()=>{
 const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
 assert.equal(pkg.name,'open-meeting-agent');assert.equal(pkg.bin['open-meeting-agent'],'bin/open-meeting-agent.js');assert.equal(pkg.bin['open-meet-agent'],'bin/open-meet-agent.js');assert.equal(pkg.bin.openmeeting,'bin/openmeeting.js');
 const run=name=>spawnSync(process.execPath,[`bin/${name}.js`,'--help'],{encoding:'utf8'});
 const current=run('open-meeting-agent'),legacy=run('openmeeting');assert.equal(current.status,0);assert.match(current.stdout,/^openmeeting /);assert.equal(current.stdout,legacy.stdout);const former=run('open-meet-agent');assert.equal(former.status,0);assert.equal(former.stdout,current.stdout);
 const installer=fs.readFileSync('installer/windows.iss','utf8');assert.match(installer,/AppName=Open Meeting Agent/);assert.match(installer,/UsePreviousGroup=no/);assert.ok(installer.includes('[InstallDelete]'));assert.match(installer,/47E58D5A-13C9-41D9-B74B-52D4DD83FEE4/);assert.ok(installer.includes('DefaultDirName={localappdata}\\Programs\\DuckMeeting'));assert.match(installer,/OutputBaseFilename=OpenMeetingAgent-/);
 assert.match(fs.readFileSync('src/workspace/web/index.html','utf8'),/class="brand-title">Open Meeting Agent</);
});
test('updater supports renamed and historical assets while rejecting unrelated repositories',()=>{
 assert.equal(repository,'jaylooloomi/open-meeting-agent');
 for(const repo of [repository,'jaylooloomi/open-meet-agent','jaylooloomi/i-want-to-duck-meeting']) for(const prefix of ['OpenMeetingAgent','OpenMeetAgent','DuckMeeting']){
 const name=`${prefix}-0.3.15-Setup-x64.exe`;const release={tag_name:'v0.3.15',assets:[name,'SHA256SUMS.txt'].map(name=>({name,browser_download_url:`https://github.com/${repo}/releases/download/v0.3.15/${name}`}))};
 assert.equal(selectRelease(release,'0.3.14').name,name);
 assert.throws(()=>selectRelease({...release,assets:release.assets.map(a=>({...a,browser_download_url:a.browser_download_url.replace(repo,'attacker/open-meeting-agent')}))},'0.3.14'),/Untrusted/);
 }
});
