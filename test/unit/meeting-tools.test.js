import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {GoogleCalendar,calendarMeetingUrl} from '../../src/google-calendar.js';
import {catchUpWindow,CatchUpService,cueClip} from '../../src/meeting-tools.js';
import {WavWriter} from '../../src/audio/wav-writer.js';

function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'duck-tools-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;
}
test('Calendar desktop OAuth validates state and PKCE, refreshes, filters events and disconnects',async t=>{
  const home=temp(t),calls=[];
  const time=Date.parse('2026-11-10T00:00:00Z');
  let now=time;
  const calendar=new GoogleCalendar(home,{env:{OPENMEETING_GOOGLE_CLIENT_ID:'desktop-test',OPENMEETING_GOOGLE_CLIENT_SECRET:'test'},
    now:()=>now,fetcher:async(url,init)=>{
      calls.push({url:String(url),init});
      if(String(url).endsWith('/token'))return Response.json({access_token:'access',expires_in:3600,...(init.body.has('code')?{refresh_token:'refresh'}:{})});
      const event={id:'next',summary:'Next meeting',start:{dateTime:'2026-11-10T01:00:00Z'},end:{dateTime:'2026-11-10T02:00:00Z'}};
      return Response.json({items:[
        {...event,hangoutLink:'https://meet.google.com/abc-defg-hij'},
        {...event,id:'teams',location:'Join https://teams.live.com/meet/12345?p=example'},
        {...event,id:'cancelled',status:'cancelled',hangoutLink:'https://meet.google.com/abc-defg-hij'},
        {...event,id:'spoof',hangoutLink:'https://meet.google.com.evil.example/abc-defg-hij'},
      ]});
    }});
  assert.deepEqual(calendar.status(),{configured:true,connected:false});
  const auth=new URL(calendar.authorize('http://127.0.0.1:8791').url);
  assert.equal(auth.origin,'https://accounts.google.com');
  assert.equal(auth.searchParams.get('scope'),'https://www.googleapis.com/auth/calendar.events.readonly');
  assert.equal(auth.searchParams.get('redirect_uri'),'http://127.0.0.1:8791/calendar/callback');
  assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
  await assert.rejects(calendar.callback(new URLSearchParams({code:'test-code',state:'spoof'})),/calendar_state_invalid/);
  assert.equal(calls.length,0);
  const callback=new URLSearchParams({code:'test-code',state:auth.searchParams.get('state')});
  await calendar.callback(callback);
  await assert.rejects(calendar.callback(callback),/calendar_state_invalid/);
  const verifier=calls[0].init.body.get('code_verifier');
  assert.equal(createHash('sha256').update(verifier).digest('base64url'),auth.searchParams.get('code_challenge'));
  assert.equal(calendar.status().connected,true);
  now+=3600000;
  const [events]=await Promise.all([calendar.events(),calendar.events()]);
  assert.deepEqual(events.map(event=>event.id),['next','teams']);
  assert.equal(calls.filter(call=>call.init.body?.get('grant_type')==='refresh_token').length,1);
  assert.equal(calls.at(-1).init.headers.Authorization,'Bearer access');
  assert.equal(calendarMeetingUrl('https://meet.google.com@evil.example/abc-defg-hij'),null);
  calendar.disconnect();
  assert.equal(calendar.status().connected,false);
  assert.equal(fs.existsSync(path.join(home,'google-calendar-token.json')),false);
  await assert.rejects(calendar.events(),/calendar_not_connected/);
});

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
