import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {main} from '../../src/cli/cli.js';
import {getConfig,withMeetingProfile} from '../../src/cli/config.js';
import {listMeetings,writeStatus} from '../../src/cli/status.js';

const urls=['abc-defg-hij','klm-nopq-rst','uvw-xyza-bcd','def-ghij-klm'].map(code=>'https://meet.google.com/'+code);
test('Reserve up to three independent recording profiles and require an exact ID to stop',async t=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'duck-slots-'));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const env={OPENMEETING_HOME:home};
  const config=getConfig(env),launches=[];
  async function cli(args){
    const output=[];
    const code=await main(args,{env,out:line=>output.push(line),err(){},spawnWorker({dir,id}){
      launches.push(id);return process.pid;
    }});
    return {code,output};
  }
  assert.equal((await cli(['join',urls[0],urls[0]])).code,1);
  assert.equal(listMeetings(config.meetingsDir).length,0);
  assert.equal((await cli(['join',...urls.slice(0,2)])).code,0);
  assert.equal((await cli(['join',urls[2]])).code,5);
  assert.equal((await cli(['join',urls[2],'--parallel'])).code,0);
  assert.equal((await cli(['join',urls[3],'--parallel'])).code,5);
  assert.equal((await cli(['leave','latest'])).code,1);
  const meetings=listMeetings(config.meetingsDir);
  assert.deepEqual(meetings.map(meeting=>meeting.status.profileSlot).sort(),[1,2,3]);
  assert.equal(new Set(meetings.map(meeting=>withMeetingProfile(config,meeting.status.profileSlot).profileDir)).size,3);
  assert.equal(meetings.some(meeting=>fs.existsSync(path.join(meeting.dir,'STOP'))),false);
  const free=meetings.find(meeting=>meeting.status.profileSlot===2);
  writeStatus(free.dir,{state:'done'});
  assert.equal((await cli(['join',urls[3],'--parallel'])).code,0);
  assert.equal(listMeetings(config.meetingsDir).find(meeting=>meeting.id===launches.at(-1)).status.profileSlot,2);
});
