import {test} from 'node:test';
import assert from 'node:assert/strict';
import {browserCase,defer,fixture,record} from './harness.js';
import {SummaryCliService} from '../../src/notes/summary-cli.js';
import {writeStatus} from '../../src/cli/status.js';
import {readMailDraft,saveMailDraft} from '../../src/notes/mail-draft.js';

const meetingRecords=[
  record('團隊同意先試用新版工作台。','Ryan','2026-11-10T03:00:10Z'),
  record('我會在十一月十三日交付操作清單。','Emma','2026-11-10T03:00:30Z'),
];
const result={
  summary:'團隊確認試用計畫。',
  discussion:['先由客服團隊試用。'],
  decisions:[{text:'採用新版工作台試用方案',source:1}],
  actions:[{text:'交付操作清單',owner:'Emma',due:'2026-11-13',source:2}],
  open:[],
  mail:{subject:'新版試用會議紀錄',body:'各位好，決議先試用新版。Emma 將於 11 月 13 日交付操作清單。'},
};
const post=(app,route,value,method='POST')=>fetch(app.url+route,{method,headers:{Origin:app.url,'Content-Type':'application/json'},body:JSON.stringify(value)});

test('Agent CLI UI writes notes, exact sources and a local mail draft; repeated requests share one job',{timeout:30000},async t=>{
 const release=defer(),entered=defer(),calls=[];
 const service=new SummaryCliService(async(provider,prompt)=>{calls.push({provider,prompt});entered.resolve();await release.promise;return result;});
 await browserCase(t,async({page,app})=>{
   app.seed('manual',{state:'done',joinedAt:'2026-11-10T03:00:00Z'},meetingRecords);
   await page.goto(app.url+'/?id=manual&secondary=none');
   await page.getByRole('button',{name:'立即整理',exact:true}).click();
   try{
     await entered.promise;
     await page.getByText('Agent CLI 正在整理會議記錄…',{exact:true}).waitFor();
     assert.ok(await page.getByRole('button',{name:'立即整理',exact:true}).isDisabled());
     assert.equal((await(await post(app,'/api/summary-cli/run',{id:'manual'})).json()).started,false);
   }finally{release.resolve();}
   await page.getByText(result.summary,{exact:true}).waitFor();
   assert.equal(calls.length,1);
   assert.match(calls[0].prompt,/團隊同意先試用新版工作台/);
   const panel=page.getByRole('region',{name:'會議記錄整理',exact:true});
   await panel.getByRole('button',{name:'決議',exact:true}).click();
   await panel.getByRole('button',{name:'定位逐字稿：採用新版工作台試用方案',exact:true}).click();
   await page.waitForFunction(()=>[...document.getElementsByClassName('source-located')].some(el=>el.textContent.includes('團隊同意先試用新版工作台')));
   await panel.getByRole('button',{name:'待辦',exact:true}).click();
   await panel.getByRole('cell',{name:/Emma/}).waitFor();
   await panel.getByText('2026-11-13',{exact:true}).waitFor();
   const data=await(await fetch(app.url+'/api/transcript?id=manual')).json();
   assert.deepEqual(data.noteItems.items.map(item=>item.source.text),meetingRecords.map(record=>record.text));
   await panel.getByRole('button',{name:'郵件',exact:true}).click();
   assert.equal(await panel.getByRole('textbox',{name:'主旨',exact:true}).inputValue(),result.mail.subject);
   assert.equal(await panel.getByRole('textbox',{name:'郵件內文',exact:true}).inputValue(),result.mail.body);
   assert.deepEqual(data.mailDraft.draft.to,[]);
 },{summaryCli:service});
});

test('Agent CLI automatic mode starts after finalization, skips historical meetings and keeps user mail edits',{timeout:30000},async t=>{
 const calls=[];
 const service=new SummaryCliService(async provider=>{calls.push(provider);return result;});
 await browserCase(t,async({page,app})=>{
   const older=app.seed('older',{state:'done',endedAt:'2026-01-01T00:00:00Z'},meetingRecords);
   const current=app.seed('current',{state:'in_call',joinedAt:'2026-11-10T03:00:00Z'},meetingRecords);
   await page.goto(app.url+'/?id=current&secondary=none');
   assert.ok(await page.getByRole('button',{name:'立即整理',exact:true}).isDisabled());
   await page.getByRole('button',{name:'設定',exact:true}).click();
   const settings=page.getByRole('dialog',{name:'工作台設定'});
   await settings.getByRole('combobox',{name:'整理 Agent'}).selectOption('claude');
   await settings.getByRole('checkbox',{name:'散會後自動整理'}).check();
   await settings.getByRole('button',{name:'儲存整理設定'}).click();
   await settings.getByText('已儲存整理設定',{exact:true}).waitFor();
   await settings.getByRole('button',{name:'關閉設定'}).click();
   assert.deepEqual(calls,[]);
   writeStatus(current,{state:'done',endedAt:new Date().toISOString()});
   await page.getByText(result.summary,{exact:true}).waitFor();
   assert.deepEqual(calls,['claude']);
   assert.equal(readMailDraft(older).draft,null);
   const draft=readMailDraft(current);
   saveMailDraft(current,{subject:'我的修改',body:'保留這段文字。',expectedRevision:draft.revision,sourceRevision:draft.sourceRevision});
   await page.getByRole('button',{name:'重新整理',exact:true}).click();
   await page.waitForFunction(async()=> (await(await fetch('/api/transcript?id=current')).json()).summary.state==='ready');
   assert.deepEqual(calls,['claude','claude']);
   assert.equal(readMailDraft(current).draft.subject,'我的修改');
 },{summaryCli:service});
});


test('Agent CLI rejects an invalid source reference and preserves the previous notes and draft',async()=>{
 const service=new SummaryCliService(async()=>({...result,decisions:[{text:'Bad citation',source:99}]}));
 const app=await fixture({summaryCli:service});
 try{
   const dir=app.seed('invalid-source',{state:'done'},meetingRecords);
   const notes='## 會議摘要\n\n這是之前核對過的紀錄。\n';
   const {writeFileSync}=await import('node:fs');
   const {join}=await import('node:path');
   writeFileSync(join(dir,'summary.md'),notes);
   const old=readMailDraft(dir);
   saveMailDraft(dir,{subject:'原本的草稿',body:'保存原內容。',expectedRevision:old.revision,sourceRevision:old.sourceRevision});
   const response=await post(app,'/api/summary-cli/run',{id:'invalid-source'});
   assert.equal(response.status,202);
   await service.jobs.get(dir)?.done;
   const data=await(await fetch(app.url+'/api/transcript?id=invalid-source')).json();
   assert.equal(data.status.summaryJob.state,'failed');
   assert.match(data.status.summaryJob.error,/來源/);
   assert.equal(data.summary.markdown,notes.trim());
   assert.equal(data.mailDraft.available,true);
   assert.equal(data.mailDraft.draft.subject,'原本的草稿');
 }finally{await app.close();}
});
