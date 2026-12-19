import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {startMockMeet} from '../mock-meet/server.js';
const sourceUrl=name=>process.env.OPENMEETING_TEST_RUNTIME?pathToFileURL(path.join(process.env.OPENMEETING_TEST_RUNTIME,'src',name)).href:new URL('../../src/'+name,import.meta.url).href;
const {configureDevicePermissions}=await import(sourceUrl('capture/device-policy.js'));
const {configureTeamsPage}=await import(sourceUrl('platforms/teams/browser.js'));
const {installAudioOutputCapture,installAudioCapture,installLocalSendCapture}=await import(sourceUrl('capture/page/audio-capture.js'));
const {getConfig}=await import(sourceUrl('cli/config.js'));
const {runSession}=await import(sourceUrl('capture/session.js'));
const {MultiTrackWriter}=await import(sourceUrl('capture/audio/multi-track-writer.js'));

async function fixture(t, html='<html><body></body></html>', muteAudio=false) {
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--autoplay-policy=no-user-gesture-required',...(muteAudio?['--mute-audio']:[])]});
  t.after(()=>browser.close());
  const context=await browser.newContext();
  await context.route('**/*',route=>route.fulfill({status:200,contentType:'text/html',body:html}));
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  t.after(()=>assert.deepEqual(errors,[]));
  return {browser,context,page};
}

test('participant restores microphone access after listener denial and preserves camera blocking',async t=>{
  const {browser,context,page}=await fixture(t);
  const origin='https://meet.google.com';
  await page.goto(origin);
  let session=await configureDevicePermissions(browser,context,origin,true);
  const states=()=>page.evaluate(async()=>Promise.all(['microphone','camera'].map(async name=>(await navigator.permissions.query({name})).state)));
  assert.deepEqual(await states(),['denied','denied']);
  await session.detach();
  session=await configureDevicePermissions(browser,context,origin,false);
  assert.deepEqual(await states(),['granted','denied']);
  await session.detach();
  assert.equal(getConfig({}).listenOnly,false);
  assert.equal(getConfig({}).muteAudio,false);
  assert.equal(getConfig({OPENMEETING_LISTEN_ONLY:'1'}).listenOnly,true);
});

test('Teams mutes on entry, retains subsequent user microphone/camera choices, and listener keeps muting',async t=>{
  const {page}=await fixture(t,`<button>Leave</button><button aria-label="Mute" onclick="window.micClicks=(window.micClicks||0)+1">Mute</button><button aria-label="Turn camera off" onclick="window.camClicks=(window.camClicks||0)+1">Camera</button><div data-tid="closed-caption-text"></div>`);
  await page.goto('https://teams.live.com/meet/123');
  assert.equal(await configureTeamsPage(page,{wasInCall:false}),'in_call');
  assert.deepEqual(await page.evaluate(()=>[micClicks,camClicks]),[1,1]);
  await configureTeamsPage(page,{wasInCall:true});
  await configureTeamsPage(page,{wasInCall:true});
  assert.deepEqual(await page.evaluate(()=>[micClicks,camClicks]),[1,1]);
  await configureTeamsPage(page,{wasInCall:true,listenOnly:true});
  assert.deepEqual(await page.evaluate(()=>[micClicks,camClicks]),[2,2]);
});

for(const muteAudio of [false,true]) test(`local and remote capture remain separate with browser playback mute=${muteAudio}`, {timeout:30000},async t=>{
  const {context,page}=await fixture(t,undefined,muteAudio);
  await context.addInitScript(installAudioOutputCapture);
  await context.addInitScript(installLocalSendCapture);
  const blocks={local:[],remote:[]};
  await page.exposeFunction('__omLocalAudio',data=>blocks.local.push(data));
  await page.exposeFunction('__omAudio',data=>blocks.remote.push(data));
  await page.goto('https://meet.google.com');
  await page.evaluate(async()=>{
    window.deviceRequests=0;
    navigator.mediaDevices.getUserMedia=()=>{window.deviceRequests++;throw new Error('must not request microphone');};
    const local=new AudioContext(),dest=local.createMediaStreamDestination(),tone=local.createOscillator();
    tone.frequency.value=440;tone.connect(dest);tone.start();await local.resume();
    window.pc=new RTCPeerConnection();window.sender=pc.addTrack(dest.stream.getAudioTracks()[0]);
    const el=document.createElement('audio');el.srcObject=dest.stream;document.body.append(el);
    const remote=new AudioContext(),sound=remote.createOscillator();sound.frequency.value=880;sound.connect(remote.destination);sound.start();await remote.resume();
    window.testContexts=[local,remote];
  });
  const opts={aligned:true,epochMs:Date.now(),scanMs:50,flushMs:100};
  await page.evaluate(installAudioCapture,opts);
  await page.evaluate(installAudioCapture,{...opts,source:'local'});
  await page.waitForFunction(()=>window.__omAudioCapture.samples>8000&&window.__omLocalAudioCapture.samples>8000);
  const peak=values=>Math.max(...values.flatMap(block=>{const b=Buffer.from(block.data,'base64');return Array.from({length:b.length/2},(_,i)=>Math.abs(b.readInt16LE(i*2)));}));
  assert.ok(peak(blocks.local)>1000);assert.ok(peak(blocks.remote)>1000);
  const energy=(values,hz)=>values.reduce((sum,block)=>{
    const pcm=Buffer.from(block.data,'base64');let real=0,imag=0;
    for(let i=0;i<pcm.length/2;i++){
      const phase=2*Math.PI*hz*i/16000,value=pcm.readInt16LE(i*2);
      real+=value*Math.cos(phase);imag+=value*Math.sin(phase);
    }
    return sum+real*real+imag*imag;
  },0);
  assert.ok(energy(blocks.local,440)>8*energy(blocks.local,880),'local lane contains local tone, not remote tone');
  assert.ok(energy(blocks.remote,880)>8*energy(blocks.remote,440),'remote lane contains remote tone, not local tone');
  assert.ok(blocks.local.every(x=>Number.isSafeInteger(x.offset)&&x.offset>=0));
  assert.equal(await page.evaluate(()=>deviceRequests),0);
  assert.deepEqual(await page.evaluate(()=>[__omLocalAudioCapture.tracks.size,__omAudioCapture.tracks.size]),[1,1]);
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'om-tone-tracks-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const writer=new MultiTrackWriter(dir,{alignSources:true});
  for(const [lane,packets] of [['mic',blocks.local],['system',blocks.remote]]){
    for(const block of packets)writer.write(lane,Buffer.from(block.data,'base64'),block.offset);
  }
  writer.close();
  const recordings=['audio.wav','audio-microphone.wav','audio-system.wav'].map(name=>fs.readFileSync(path.join(dir,name)));
  assert.equal(new Set(recordings.map(b=>b.length)).size,1,'mixed and split recordings share one timeline');
  for(const wav of recordings)assert.equal(wav.readUInt32LE(40),wav.length-44);
  const saved=wav=>[{data:wav.subarray(44).toString('base64')}];
  assert.ok(energy(saved(recordings[1]),440)>8*energy(saved(recordings[1]),880));
  assert.ok(energy(saved(recordings[2]),880)>8*energy(saved(recordings[2]),440));
  await page.evaluate(()=>{sender.track.enabled=false;});
  const count=blocks.local.length;
  await page.waitForFunction(expected=>__omLocalAudioCapture.samples>=expected,await page.evaluate(()=>__omLocalAudioCapture.samples+16000));
  assert.ok(blocks.local.length>count);
  assert.equal(peak(blocks.local.slice(-2)),0,'muted outgoing track records silence');
  await page.evaluate(async()=>sender.replaceTrack(null));
  await page.waitForFunction(()=>__omLocalAudioCapture.tracks.size===0);
  await page.evaluate(async()=>{await __omAudioCapture.stop();await __omLocalAudioCapture.stop();pc.close();await Promise.all(testContexts.map(ctx=>ctx.close()));});
});

for (const listenOnly of [false,true]) test(`Meet full session preserves ${listenOnly?'listener restrictions':'user device choices'} after entry`,{timeout:60000},async t=>{
  const mock=await startMockMeet(),home=fs.mkdtempSync(path.join(os.tmpdir(),'duck-participant-'));
  t.after(async()=>{await mock.close();fs.rmSync(home,{recursive:true,force:true});});
  const config=getConfig({OPENMEETING_HOME:home,OPENMEETING_HEADLESS:'1',OPENMEETING_ALLOW_ANY_HOST:'1',OPENMEETING_POLL_MS:'100',OPENMEETING_MAX_DURATION_MS:'12000',OPENMEETING_LISTEN_ONLY:listenOnly?'1':'0'});
  const code='abc-defg-hij',id='participant-test',dir=path.join(home,'meetings',id);let finalDevices,startedMuted;
  const errors=[];
  const result=await runSession({config,id,code,dir,url:mock.urlFor(code,{scenario:'happy',lobbyMs:10,captionLeadMs:0,captionStepMs:0.01,endAfterMs:8000}),hooks:{
    onPage:async page=>{
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
    },
    afterReady:async page=>{
      startedMuted=await page.evaluate(()=>[__mock.micOff,__mock.camOff]);
      await page.getByRole('button',{name:'Turn on microphone',exact:true}).click();
      await page.getByRole('button',{name:'Turn on camera',exact:true}).click();
    },
    beforeClose:async page=>{finalDevices=await page.evaluate(()=>[__mock.micOff,__mock.camOff]);},
  }});
  assert.equal(result.state,'done',JSON.stringify(result.error));
  assert.deepEqual(startedMuted,[true,true]);
  assert.deepEqual(finalDevices,listenOnly?[true,true]:[false,true]);
  assert.deepEqual(errors,[]);
  assert.ok(fs.existsSync(path.join(dir,'audio.wav')));
  if(!listenOnly)for(const file of ['audio-microphone.wav','audio-system.wav'])assert.ok(fs.existsSync(path.join(dir,file)));
});
