import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {catchUpWindow,CatchUpService,cueClip} from '../../src/workspace/meeting-tools.js';
import {WavWriter} from '../../src/capture/audio/wav-writer.js';

function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duck-tools-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;
}
test('Catch-up isolates the time window and only accepts evidence from its snapshot',async t=>{
  const home=temp(t),now=Date.parse('2026-11-10T00:10:00Z');
  const make=(minutes,text,speaker='Ryan')=>({t0:new Date(now-minutes*60000).toISOString(),text,speaker});
  const data={id:'a',status:{state:'done',endedAt:new Date(now).toISOString()},records:[make(6,'outside'),make(2,'Arthur, can you check?')],pending:[]};
  const window=catchUpWindow(data,{minutes:5},['Arthur'],now);
  assert.equal(window.records.length,1);assert.equal(window.records[0].mention,true);
  assert.throws(()=>catchUpWindow(data,{minutes:5,since:new Date(now+1000).toISOString()},[],now),/catch_up_invalid_window/);
  const service=new CatchUpService(home,async()=>({items:[{category:'question',text:'Arthur needs to check',source:1}]}));
  const [item]=await service.summarize(window);
  assert.equal(item.source.text,'Arthur, can you check?');
  const invalid=new CatchUpService(home,async()=>({items:[{category:'action',text:'Wrong source',source:2}]}));
  await assert.rejects(invalid.summarize(window),/catch_up_invalid_summary/);
});

test('Cue playback extracts the corresponding PCM from an active Meet only',t=>{
  const dir=temp(t),writer=new WavWriter(path.join(dir,'audio.wav'),{sampleRate:100});
  t.after(()=>writer.close());
  for(let second=0;second<15;second++)writer.write(Buffer.alloc(200,second));
  const status={state:'in_call',joinedAt:'2026-11-10T00:00:00Z'};
  const event={source:{time:'2026-11-10T00:00:06Z'}};
  const clip=cueClip(dir,status,event);
  assert.equal(clip.toString('ascii',0,4),'RIFF');
  assert.equal(clip.readUInt32LE(40),2200);
  assert.equal(clip[44],4);
  assert.equal(clip.at(-1),14);
  assert.equal(cueClip(dir,{...status,source:'teams'},event),null);
});
