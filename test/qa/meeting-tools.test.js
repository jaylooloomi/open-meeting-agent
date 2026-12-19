import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {browserCase,record} from './harness.js';
import {CatchUpService} from '../../src/workspace/meeting-tools.js';
import {configureTeamsPage,readTeamsParticipantCount} from '../../src/platforms/teams/browser.js';

test('Manual batch start accepts Google Meet links from the workbench',{timeout:30000},async t=>{
  const calls=[];
  await browserCase(t,async({page,app,ui})=>{
    app.seed('join-qa',{state:'done'},[record('Manual capture')]);
    await ui.open(app);
    const rejected=await fetch(app.url+'/api/meetings/join',{
      method:'POST',headers:{Origin:app.url,'Content-Type':'application/json'},
      body:JSON.stringify({urls:['https://meet.google.com@evil.example/abc-defg-hij']}),
    });
    assert.equal(rejected.status,400);
    assert.deepEqual(calls,[]);
    await page.getByRole('button',{name:'＋ 新增記錄',exact:true}).click();
    const links=['https://meet.google.com/abc-defg-hij','https://meet.google.com/klm-nopq-rst'];
    await page.getByRole('textbox',{name:'線上會議連結'}).fill(links.join('\n'));
    await page.getByRole('button',{name:'開始記錄線上會議'}).click();
    await page.getByRole('textbox',{name:'線上會議連結'}).waitFor({state:'hidden'});
    await page.waitForURL(/id=join-qa/);
    assert.deepEqual(calls.map(group=>group.map(value=>new URL(value).pathname.split('/').at(-1))),[
      ['abc-defg-hij','klm-nopq-rst'],
    ]);
  },{launchMeetings:async urls=>{calls.push(urls);return {ids:['join-qa'],error:null};}});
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
    const quickButton=page.getByRole('button',{name:'最近 5 分鐘重點',exact:true});
    const quick=page.getByRole('region',{name:'最近 5 分鐘重點',exact:true});
    await quickButton.click();
    await quick.getByText(/I will confirm the QA checklist/).waitFor();
    assert.equal(await quick.getByText(/Old unrelated discussion/).count(),0);
    assert.equal(await page.getByRole('dialog').count(),0);
    assert.equal(prompt,undefined);
    await quick.getByRole('button',{name:'看原句'}).click();
    await page.waitForFunction(()=>[...document.getElementsByClassName('source-located')].some(row=>row.textContent.includes('I will confirm the QA checklist')));
    await quickButton.click();
    await quick.waitFor({state:'hidden'});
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

test('Copy action items includes status, owner and due date without the rest of the notes',{timeout:30000},async t=>{
  await browserCase(t,async({page,context,app,ui})=>{
    const folder=app.seed('copy-actions',{state:'done'},[record('Example transcript')]);
    fs.writeFileSync(path.join(folder,'summary.md'),[
      '# Meeting','## 摘要','Private discussion','## 行動事項',
      '| 事項 | 負責人 | 期限 |','| --- | --- | --- |','| 驗證新版 | Emma | 週五 |',
      '## 決議','Keep the old workflow',
    ].join('\n'));
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    await ui.open(app,'?id=copy-actions');
    await page.getByRole('button',{name:'待辦',exact:true}).click();
    const copy=page.getByRole('button',{name:'只複製待辦',exact:true});
    await copy.click();
    await page.getByText('已複製待辦',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'- [ ] 驗證新版 · 負責人 Emma · 期限 週五');
    await page.getByRole('checkbox',{name:'完成待辦：驗證新版',exact:true}).check();
    await page.getByText('已完成待辦；原始會議紀錄保持不變',{exact:true}).waitFor();
    await copy.click();
    await page.getByText('已複製待辦',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'- [x] 驗證新版 · 負責人 Emma · 期限 週五');
  },{viewport:{width:390,height:844}});
});
