import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {runTeamsRecording} from '../../src/platforms/teams/recording.js';
import {writeStatus,readStatus} from '../../src/cli/status.js';

test('listen-only worker never selects or requests a microphone',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'om-listener-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const config={home:dir,repoRoot:dir,meetingsDir:dir,maxDurationMs:20,listenOnly:true};let finish,options;
  const service={current:null,async start(input){options=input;this.current={finished:new Promise(r=>finish=r)};return {token:'test'};},stop(){this.current.stopping=true;writeStatus(dir,{state:'done'});finish();}};
  const output={id:2,name:'speaker',channels:2,sampleRate:48000};
  const result=await runTeamsRecording({config,dir,id:'listener',url:'https://teams.live.com/meet/123',status:{teamsBrowserEnabled:false}},
    {service,list:async()=>({inputs:[],outputs:[output],defaultInput:-1,defaultOutput:2})});
  assert.equal(options.listenOnly,true);assert.equal(options.input,undefined);assert.equal(options.output,2);
  assert.equal(result.deviceMode,'listen-only');assert.equal(result.deviceSelection.input,null);
});

test('managed worker selects devices, owns duration, preserves session identity and releases signal handlers',async(t)=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'openmeeting-teams-worker-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const config={home:dir,repoRoot:dir,meetingsDir:dir,maxDurationMs:20};const id='test-session';
  writeStatus(dir,{id,state:'starting',source:'teams'});
  const before=process.listenerCount('SIGTERM');let finish,options,reason;
  const service={current:null,async start(input){options=input;this.current={stopping:false,finished:new Promise(r=>finish=r)};return {token:'local-test'};},stop(token,value){assert.equal(token,'local-test');reason=value;this.current.stopping=true;writeStatus(dir,{state:'done'});finish();}};
  const device={id:1,name:'mic',channels:1,sampleRate:16000};
  let browserClosed=false,browserConfig;
  const final=await runTeamsRecording({config,dir,id,url:'https://teams.live.com/meet/123',status:{displayName:'Arthur Wang'}},{service,startBrowser:async({config:c})=>{browserConfig=c;return {close:async()=>{browserClosed=true;}};},list:async()=>({inputs:[device],outputs:[{...device,id:2,name:'speaker'}],defaultInput:1,defaultOutput:2})});
  assert.equal(browserConfig.displayName,'Arthur Wang');
  assert.equal(options.managed,true);assert.equal(options.meetingId,id);assert.equal(options.meetingDir,dir);
  assert.equal(reason,'max_duration');assert.equal(final.state,'done');assert.equal(readStatus(dir).deviceSelection.teamsDeviceDetected,false);
  assert.equal(process.listenerCount('SIGTERM'),before);
  assert.equal(browserClosed,true);
});

for(const enabled of [true,false]) test(`browser ${enabled?'failure retains audio fallback':'disabled never launches Chrome'}`,async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'om-teams-fallback-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const config={home:dir,repoRoot:dir,meetingsDir:dir,maxDurationMs:20};let resolve,launches=0;
  const service={current:null,async start(){this.current={finished:new Promise(r=>resolve=r)};return {token:'test'};},stop(){this.current.stopping=true;writeStatus(dir,{state:'done'});resolve();}};
  const device={id:1,name:'mic',channels:1,sampleRate:16000};
  const result=await runTeamsRecording({config,dir,id:'test',url:'https://teams.live.com/meet/123',status:{teamsBrowserEnabled:enabled}},
    {service,list:async()=>({inputs:[device],outputs:[{...device,id:2}],defaultInput:1,defaultOutput:2}),startBrowser:async()=>{launches++;throw new Error('profile locked');}});
  assert.equal(result.state,'done');assert.equal(launches,enabled?1:0);
  assert.equal(result.teamsBrowser.state,enabled?'unavailable':'disabled');
});
