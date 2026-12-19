import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {AudioPreparation} from '../../src/capture/audio-preparation.js';
import {MicrophoneService} from '../../src/capture/microphone.js';

function config(t){const home=fs.mkdtempSync(path.join(os.tmpdir(),'audio-preparation-'));t.after(()=>fs.rmSync(home,{recursive:true,force:true}));return {home,repoRoot:home,meetingsDir:path.join(home,'meetings')};}
test('fresh installation prepares once, reports real byte progress and verifies selected-language models',async t=>{
 const c=config(t);let installed=false,calls=0,checks=0,release;const wait=new Promise(r=>release=r);
 const p=new AudioPreparation(c,{check:async(_,o)=>{assert.equal(o.language,'en');checks++;return installed;},setup:async(_,o)=>{calls++;assert.equal(o.language,'en');o.onProgress('models');o.log('{"type":"setup-progress","downloaded":1024,"total":4096}\n');await wait;installed=true;}});
 assert.equal(p.start('en').state,'checking');p.start('en');await new Promise(r=>setImmediate(r));
 assert.equal(calls,1);assert.deepEqual(p.snapshot().download,{bytes:1024,total:4096});
 const copy=p.snapshot();copy.download.bytes=0;assert.equal(p.snapshot().download.bytes,1024);
 release();await p.ensureReady('en');assert.equal(p.snapshot().state,'ready');assert.equal(checks,2);assert.equal(calls,1);
});
test('usable installation starts offline without reinstalling or repeatedly loading models',async t=>{
 let checks=0;const p=new AudioPreparation(config(t),{check:async()=>{checks++;return true;},setup:async()=>assert.fail('must not download')});
 await p.ensureReady('zh');await p.ensureReady('zh');assert.equal(checks,1);assert.equal(p.snapshot().state,'ready');
});
test('network failure is explicit, does not auto-loop, retains files and supports an explicit retry',async t=>{
 const c=config(t);fs.writeFileSync(path.join(c.home,'completed-model'),'keep');let attempts=0,installed=false;
 const p=new AudioPreparation(c,{check:async()=>installed,setup:async()=>{attempts++;if(attempts===1)throw new Error('network failed at private/path');installed=true;}});
 await assert.rejects(p.ensureReady('zh'),/尚未完成/);assert.equal(p.snapshot().state,'failed');assert.ok(!JSON.stringify(p.snapshot()).includes('private/path'));
 await assert.rejects(p.ensureReady('zh'));assert.equal(attempts,1);
 p.start('zh',{retry:true});await p.ensureReady('zh');assert.equal(attempts,2);assert.equal(fs.readFileSync(path.join(c.home,'completed-model'),'utf8'),'keep');assert.ok(!fs.existsSync(c.meetingsDir));
});
test('successful download is not ready until offline validation succeeds',async t=>{
 const p=new AudioPreparation(config(t),{check:async()=>false,setup:async()=>{}});await assert.rejects(p.ensureReady('zh'));assert.equal(p.snapshot().state,'failed');
});
test('language changes require their own check and invalid languages cannot execute setup',async t=>{
 const seen=[];const p=new AudioPreparation(config(t),{check:async(_,o)=>{seen.push(o.language);return true;}});
 await p.ensureReady('zh');await p.ensureReady('en');assert.deepEqual(seen,['zh','en']);assert.throws(()=>p.start('invalid'));assert.equal(p.snapshot().state,'ready');
});
test('real capture never creates a meeting or opens devices when model preparation fails',async t=>{
 const c=config(t);const preparation=new AudioPreparation(c,{check:async()=>false,setup:async()=>{throw Error('offline');}});
 const microphone=new MicrophoneService({...c,preparation});await assert.rejects(microphone.start(),/尚未完成/);assert.equal(microphone.current,null);assert.ok(!fs.existsSync(c.meetingsDir));
});
