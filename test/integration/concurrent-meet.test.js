import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {main} from '../../src/cli/cli.js';
import {listMeetings} from '../../src/cli/status.js';
import {startMockMeet} from '../mock-meet/server.js';

test('Three Chrome workers isolate audio and subtitles and finalize when each host ends the call',{timeout:120000},async t=>{
  const mock=await startMockMeet();
  fs.mkdirSync('test/.tmp',{recursive:true});
  const home=fs.mkdtempSync(path.resolve('test/.tmp/concurrent-meet-')),root=path.join(home,'meetings');
  t.after(()=>mock.close());
  const env={...process.env,OPENMEETING_HOME:home,OPENMEETING_PROFILE:path.join(home,'chrome-profile'),
    OPENMEETING_HEADLESS:'1',OPENMEETING_ALLOW_ANY_HOST:'1',OPENMEETING_LAUNCHER:'spawn',OPENMEETING_POLL_MS:'200'};
  async function cli(args){
    const logs=[];
    const code=await main(args,{env,out:line=>logs.push(line),err:line=>logs.push(line)});
    return {code,logs};
  }
  const options={scenario:'happy',lobbyMs:300,captionStepMs:0.3,endAfterMs:1200};
  const prefixes=['Room Alpha','Room Beta','Room Gamma'];
  const joined=await cli(['join',...['abc-defg-hij','klm-nopq-rst','uvw-xyza-bcd'].map((code,index)=>
    mock.urlFor(code,{...options,captionPrefix:prefixes[index],noaudio:index===1?1:0}))]);
  assert.equal(joined.code,0,joined.logs.join('\n'));
  const meetings=listMeetings(root).sort((a,b)=>a.status.profileSlot-b.status.profileSlot);
  assert.equal(meetings.length,3);
  assert.equal(new Set(meetings.map(meeting=>meeting.status.pid)).size,3);
  assert.deepEqual(meetings.map(meeting=>meeting.status.profileSlot),[1,2,3]);
  const outcomes=await Promise.all(meetings.map(({id})=>cli(['wait',id,'--timeout-min','1'])));
  for(const outcome of outcomes)assert.equal(outcome.code,0,outcome.logs.join('\n'));
  const finished=listMeetings(root).sort((a,b)=>a.status.profileSlot-b.status.profileSlot);
  for(const [index,{dir,status}] of finished.entries()){
    assert.equal(status.state,'done');assert.equal(status.endReason,'meeting_ended');
    assert.ok(status.stats.utterances>0);
    const transcript=fs.readFileSync(path.join(dir,'transcript.jsonl'),'utf8');
    assert.ok(transcript.includes(prefixes[index]));
    assert.ok(prefixes.every((prefix,other)=>other===index||!transcript.includes(prefix)));
  }
  assert.ok(finished[0].status.stats.audioPeak>0,'First session records its remote tone');
  assert.equal(finished[1].status.stats.audioPeak,0,'Second session cannot pick up the first meeting tone');
  assert.ok(finished[2].status.stats.audioPeak>0,'Third session records its remote tone');
});
