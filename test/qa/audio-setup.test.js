import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {AudioPreparation} from '../../src/capture/audio-preparation.js';
import {fixture,consoleGuard,devices} from './harness.js';

async function browserFor(t){const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});t.after(()=>browser.close());const context=await browser.newContext();await context.addInitScript(()=>{const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);globalThis.qaPermissionRequests=0;navigator.mediaDevices.getUserMedia=(...a)=>{qaPermissionRequests++;return capture(...a);};});return context;}
test('new-user preparation blocks capture, displays failure, retries and only then records',{timeout:45000},async t=>{
 let installed=false,attempts=0,release;const gate=new Promise(r=>release=r);
 const app=await fixture();t.after(()=>app.close());const preparation=new AudioPreparation({home:app.home,repoRoot:app.home},{check:async()=>installed,setup:async(_,o)=>{attempts++;o.onProgress('models');if(attempts===1){await gate;throw Error('simulated connection interrupted');}installed=true;}});
 // The HTTP adapter remains synthetic; preparation is the production controller.
 const context=await browserFor(t),page=await context.newPage(),guard=consoleGuard(page);
 // Expose the same controller through the fixture's microphone boundary below.
 app.setPreparation(preparation);
 await page.goto(app.url);await page.getByRole('button',{name:'＋ 新增記錄',exact:true}).click();await page.locator('#mic-start').click();
 await page.getByText('正在下載辨識模型…',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>qaPermissionRequests),0);assert.equal(app.calls.start.length,0);
 release();await page.getByText('語音辨識準備失敗',{exact:true}).waitFor();assert.equal(await page.evaluate(()=>qaPermissionRequests),0);assert.equal(app.calls.start.length,0);
 for(const theme of ['light','dark']){await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);for(const width of [1280,390]){await page.setViewportSize({width,height:960});const bounds=await page.locator('#audio-setup-status').boundingBox();assert.ok(bounds.width>0&&bounds.x>=0&&bounds.x+bounds.width<=width+1);await page.locator('#audio-setup-status').screenshot({path:`test/.tmp/audio-preparation-${theme}-${width}.png`});}}
 await page.locator('#audio-setup-retry').click();await page.waitForFunction(()=>qaPermissionRequests===1);await page.waitForFunction(()=>document.querySelector('#end-record')?.hidden===false);assert.equal(attempts,2);assert.equal(app.calls.start.length,1);
 await page.locator('#end-record').click();await page.getByText('記錄已保存',{exact:true}).waitFor();guard.assertClean();
});
test('cancel during download never opens the microphone after setup finishes',{timeout:20000},async t=>{
 let installed=false,release;const gate=new Promise(r=>release=r);const app=await fixture();t.after(()=>app.close());const p=new AudioPreparation({home:app.home,repoRoot:app.home},{check:async()=>installed,setup:async()=>{await gate;installed=true;}});app.setPreparation(p);
 const context=await browserFor(t),page=await context.newPage();await page.goto(app.url);await page.getByRole('button',{name:'＋ 新增記錄',exact:true}).click();await page.locator('#mic-start').click();await page.locator('#audio-setup-status[aria-busy=true]').waitFor();await page.locator('#cancel-record').click();release();await p.running;await page.waitForTimeout(700);assert.equal(await page.evaluate(()=>qaPermissionRequests),0);assert.equal(app.calls.start.length,0);
});
test('setup API is same-origin, validates requests, shares the job and does not start capture',{timeout:15000},async t=>{
 const app=await fixture();t.after(()=>app.close());let setups=0,installed=false;const p=new AudioPreparation({home:app.home,repoRoot:app.home},{check:async()=>installed,setup:async()=>{setups++;installed=true;}});app.setPreparation(p);
 const post=(body,origin=app.url)=>fetch(app.url+'/api/audio-setup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal((await post({},'https://attacker.example')).status,403);assert.equal((await post({home:'outside'})).status,400);assert.equal((await post([])).status,400);assert.equal((await post({retry:'yes'})).status,400);assert.equal(setups,0);
 await Promise.all([post({}),post({})]);if(p.running)await p.running;assert.equal(setups,1);assert.equal(app.calls.start.length,0);assert.equal((await (await fetch(app.url+'/api/audio-setup')).json()).state,'ready');
});
test('computer audio prepares dependencies before listing Windows devices and can retry without recording',{timeout:25000},async t=>{
 const app=await fixture();t.after(()=>app.close());let installed=false,attempts=0;
 const p=new AudioPreparation({home:app.home,repoRoot:app.home},{check:async()=>installed,setup:async()=>{attempts++;if(attempts===1)throw Error('offline');installed=true;}});app.setPreparation(p);
 const context=await browserFor(t),page=await context.newPage();let deviceRequests=0;
 await page.route('**/api/audio-devices',route=>{assert.equal(installed,true);deviceRequests++;return route.fulfill({json:devices});});
 await page.goto(app.url);await page.getByRole('button',{name:'＋ 新增記錄',exact:true}).click();await page.locator('#audio-mode').selectOption('teams');await page.getByText('語音辨識準備失敗',{exact:true}).waitFor();assert.equal(deviceRequests,0);
 await page.locator('#audio-setup-retry').click();await page.waitForFunction(()=>!document.querySelector('#mic-start').disabled);assert.equal(deviceRequests,1);assert.equal(attempts,2);assert.equal(app.calls.start.length,0);assert.equal(await page.evaluate(()=>qaPermissionRequests),0);
});
