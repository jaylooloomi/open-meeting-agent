import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const sourceUrl=name=>process.env.OPENMEETING_TEST_RUNTIME?pathToFileURL(path.join(process.env.OPENMEETING_TEST_RUNTIME,'src',name)).href:new URL('../../src/'+name,import.meta.url).href;
const {configureDevicePermissions}=await import(sourceUrl('capture/device-policy.js'));
const {main}=await import(sourceUrl('cli/cli.js'));
const {readStatus}=await import(sourceUrl('cli/status.js'));

test('permission failures do not silently block participant devices; listener falls back to explicit denial',async()=>{
  let denied=0;
  const context={pages:()=>[],grantPermissions:async permissions=>{assert.deepEqual(permissions,[]);denied++;}};
  const browser={newBrowserCDPSession:async()=>{throw new Error('CDP unavailable');}};
  await assert.rejects(configureDevicePermissions(browser,context,'https://meet.google.com',false),/Cannot configure/);
  assert.equal(denied,0);
  assert.equal(await configureDevicePermissions(browser,context,'https://meet.google.com',true),null);
  assert.equal(denied,1);
});

for(const listener of [false,true])test(`CLI stores ${listener?'listener':'participant'} mode for the detached worker`,async t=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'participant-cli-'));let observed;
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const code=await main(['join','https://meet.google.com/abc-defg-hij','--no-open',...(listener?['--listen-only']:[])],{
    env:{OPENMEETING_HOME:home,OPENMEETING_HEADLESS:'1',OPENMEETING_LIVE_PANEL:'0'},out:()=>{},err:()=>{},
    spawnWorker:({dir})=>{observed=readStatus(dir).listenOnly;return {pid:process.pid};},
  });
  assert.equal(code,0);assert.equal(observed,listener);
});
