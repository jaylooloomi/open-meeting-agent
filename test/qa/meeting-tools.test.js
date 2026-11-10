import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {browserCase,record} from './harness.js';
import {CatchUpService} from '../../src/meeting-tools.js';
import {configureTeamsPage,readTeamsParticipantCount} from '../../src/teams-browser.js';

test('Calendar and manual batch start use the workbench join flow',{timeout:30000},async t=>{
  const calls=[];
  const url='https://meet.google.com/abc-defg-hij';
  const calendar={status:()=>({configured:true,connected:true}),events:async()=>[{
    id:'calendar-test',title:'Calendar QA',startsAt:new Date(Date.now()+120000).toISOString(),url,
  }]};
  await browserCase(t,async({page,app,ui})=>{
    app.seed('calendar-qa',{state:'done'},[record('Calendar capture')]);
    await ui.open(app);
    await page.getByText('會議即將開始 · Calendar QA',{exact:true}).waitFor();
    await page.getByRole('button',{name:'Google 日曆',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'Google 日曆',exact:true});
    await dialog.getByRole('button',{name:'開始記錄',exact:true}).click();
    await dialog.waitFor({state:'hidden'});
    await page.waitForURL(/id=calendar-qa/);
    await page.getByRole('button',{name:'＋ 新增記錄',exact:true}).click();
    const second='https://meet.google.com/klm-nopq-rst';
    await page.getByRole('textbox',{name:'線上會議連結'}).fill(url+'\n'+second);
    await page.getByRole('button',{name:'開始記錄線上會議'}).click();
    await page.getByRole('textbox',{name:'線上會議連結'}).waitFor({state:'hidden'});
    assert.deepEqual(calls.map(group=>group.map(value=>new URL(value).pathname.split('/').at(-1))),[
      ['abc-defg-hij'],['abc-defg-hij','klm-nopq-rst'],
    ]);
  },{calendar,launchMeetings:async urls=>{calls.push(urls);return {ids:['calendar-qa'],error:null};}});
});

test('Teams only treats an explicit end state after admission as the end of a call',{timeout:30000},async t=>{
  await browserCase(t,async({page})=>{
    await page.route('https://teams.live.com/**',route=>route.fulfill({
      contentType:'text/html; charset=utf-8',
      body:'<button aria-label="離開 (Ctrl+Shift+H)">離開</button><p>會議已結束</p>',
    }));
    await page.goto('https://teams.live.com/meet/12345');
    assert.equal(await configureTeamsPage(page,{language:'unsupported'}),'in_call');
    await page.setContent('<button aria-label="人員 (2)"><span>2</span></button>');
    assert.equal(await readTeamsParticipantCount(page),2);
    await page.setContent('<button aria-label="People"><span>1</span></button><p>Meeting ID 937</p>');
    assert.equal(await readTeamsParticipantCount(page),1);
    await page.setContent('<button aria-label="People (2)"><span>1</span></button>');
    assert.equal(await readTeamsParticipantCount(page),null);
    await page.setContent('<button aria-label="People"></button><p>1</p>');
    assert.equal(await readTeamsParticipantCount(page),null);
    await page.setContent('<button>Join now</button><p>會議已結束</p>');
    assert.equal(await configureTeamsPage(page,{wasInCall:true}),'waiting_page');
    await page.setContent('<h1>會議已結束</h1><button>Join now</button>');
    assert.equal(await configureTeamsPage(page,{wasInCall:true}),'ended');
  });
});

test('Catch-up summarizes only recent speech and opens its exact source',{timeout:30000},async t=>{
  let prompt;
  const catchUp=new CatchUpService('.',async(_,value)=>{prompt=value;return {items:[{category:'action',text:'Confirm QA checklist',source:1}]};});
  await browserCase(t,async({page,app,ui})=>{
    const end=new Date().toISOString(),recent=new Date(Date.now()-60000).toISOString(),older=new Date(Date.now()-360000).toISOString();
    const dir=app.seed('recent-qa',{state:'done',endedAt:end},[record('Old unrelated discussion','QA speaker',older),record('I will confirm the QA checklist','Ryan',recent)]);
    await ui.open(app,'?id=recent-qa');
    await page.getByRole('button',{name:'我剛錯過什麼',exact:true}).click();
    const dialog=page.getByRole('dialog',{name:'我剛錯過什麼',exact:true});
    await dialog.getByText(/I will confirm the QA checklist/).waitFor();
    assert.equal(await dialog.getByText(/Old unrelated discussion/).count(),0);
    await dialog.getByRole('button',{name:'請 Agent 整理此段'}).click();
    await dialog.getByText(/Confirm QA checklist/).waitFor();
    assert.doesNotMatch(prompt,/Old unrelated discussion/);
    await dialog.getByRole('button',{name:'看原句'}).click();
    await page.waitForFunction(()=>[...document.getElementsByClassName('source-located')].some(row=>row.textContent.includes('I will confirm the QA checklist')));
    assert.equal(fs.existsSync(path.join(dir,'summary.md')),false);
  },{catchUp,viewport:{width:1024,height:768}});
});
