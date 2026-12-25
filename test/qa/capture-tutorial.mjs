// Captures the real workspace for the tutorial videos, with isolated fictional records.
// Writes images and element positions to test/.tmp/tutorial-media/ui/<language>/. Run by scripts/generate-tutorial-media.mjs.
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright-core';
import {fixture,record,consoleGuard} from './harness.js';
import {createWavHeader} from '../../src/capture/audio/wav-writer.js';
import {readMailDraft,saveMailDraft} from '../../src/notes/mail-draft.js';

const VIEWPORT={width:1600,height:900};
const start='2026-12-03T02:00:00.000Z',times=[10,25,35,45];
const speakers=['Alex Chen','Jordan Lee','Jordan Lee','Maya Lin'];
const lines={
  'zh-TW':['先簡化錄音流程，讓使用者貼上會議連結就能開始。','決議：會議切換統一放在左側清單。','我會整理操作流程，Maya 檢查手機版，期限都是十二月八日。','好的，我會檢查手機版並回報結果。'],
  en:['Let’s simplify recording so people can get started with a meeting link.','Decision: keep meeting selection in the sidebar.','I will document the workflow. Maya will review mobile. Both are due December 8.','Sounds good. I will review the mobile layout and share the results.']
};
const text={
  en:{title:'Product design weekly',quote:'View quote',locate:'Locate transcript',mail:'Mail',body:'Email body',save:'Save draft',
    task:'Document the recording workflow',greeting:'Hello team,',edited:'Hi all, please check these notes by Friday.',
    summary:(r)=>`# Product design weekly\n\n## Meeting summary\nSimplify the recording workflow and validate desktop and mobile layouts.\n\n## Confirmed decisions\n| Decision | Source quote | Source time |\n| --- | --- | --- |\n| Keep meeting selection in the sidebar. | ${r[1].text} | ${r[1].t0} |\n\n## Action items\n| Task | Owner | Due | Source quote | Source time |\n| --- | --- | --- | --- | --- |\n| Document the recording workflow | Jordan Lee | 2026/12/08 | ${r[2].text} | ${r[2].t0} |\n| Review the mobile layout | Maya Lin | 2026/12/08 | ${r[2].text} | ${r[2].t0} |\n\n## Open questions\n- The release date has not been confirmed.\n`,
    subject:'[Meeting notes] Product design weekly | Dec 3',
    mailBody:'Hello team,\n\nSummary: simplify recording and validate desktop and mobile layouts.\nDecision: keep meeting selection in the sidebar.\n\nJordan Lee: document the workflow, due Dec 8.\nMaya Lin: review the mobile layout, due Dec 8.'},
  'zh-TW':{title:'產品設計週會',quote:'查看原文',locate:'定位逐字稿',mail:'郵件',body:'郵件內文',save:'儲存草稿',
    task:'整理錄音操作流程',greeting:'各位好，',edited:'各位好，請在週五前確認以下紀錄。',
    summary:(r)=>`# 產品設計週會\n\n## 會議摘要\n簡化錄音流程，完成桌面與手機版的操作驗收。\n\n## 已確認決議\n| 決議 | 來源原文 | 來源時間 |\n| --- | --- | --- |\n| 會議切換統一放在左側清單。 | ${r[1].text} | ${r[1].t0} |\n\n## 後續待辦\n| 事項 | 負責人 | 期限 | 來源原文 | 來源時間 |\n| --- | --- | --- | --- | --- |\n| 整理錄音操作流程 | Jordan Lee | 2026/12/08 | ${r[2].text} | ${r[2].t0} |\n| 檢查手機版布局 | Maya Lin | 2026/12/08 | ${r[2].text} | ${r[2].t0} |\n\n## 未確認事項與風險\n- 正式上線日期尚未確認。\n`,
    subject:'[會議紀錄] 產品設計週會｜12/03',
    mailBody:'各位好，\n\n摘要：簡化錄音流程，完成桌面與手機版驗收。\n決議：會議切換統一放在左側清單。\n\nJordan Lee：整理操作流程，12/08 前完成。\nMaya Lin：檢查手機版布局，12/08 前完成。'}
};

async function capture(browser,language){
  const app=await fixture(),en=language==='en',t=text[language],source=lines[language],translated=lines[en?'zh-TW':'en'];
  const out=path.resolve('test/.tmp/tutorial-media/ui',language);
  fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
  const records=source.map((value,i)=>({...record(value,speakers[i],new Date(Date.parse(start)+times[i]*1000).toISOString()),language}));
  const boxes={};
  const context=await browser.newContext({viewport:VIEWPORT,deviceScaleFactor:2,locale:language,timezoneId:'Asia/Taipei'});
  try{
    await context.addInitScript(l=>{if(location.protocol!=='http:')return;localStorage.setItem('duck-meeting:theme','dark');localStorage.setItem('duck-meeting:ui-language',l);},language);
    await context.route(url=>!['127.0.0.1','localhost'].includes(url.hostname),route=>route.abort());
    await context.route('**/favicon.ico',route=>route.fulfill({status:204}));
    await context.route('**/api/translate',route=>route.fulfill({json:{translations:route.request().postDataJSON().texts.map(v=>translated[source.indexOf(v)]||v)}}));
    const page=await context.newPage(),guard=consoleGuard(page);page.setDefaultTimeout(10000);
    const shot=async name=>{await page.mouse.move(2,2);await page.waitForTimeout(120);await page.screenshot({path:path.join(out,name+'.png')});};
    const box=async(name,locator)=>{const b=await locator.boundingBox();if(!b)throw new Error(`No position for ${name}`);boxes[name]=b;};
    const open=async(id,ready,notes='overview')=>{
      await page.goto(`${app.url}/?id=${id}&primary=${language}&secondary=${en?'zh-TW':'en'}&notes=${notes}`);
      await page.getByRole('heading',{name:t.title,exact:true}).waitFor();
      if(ready)await page.getByText(ready,{exact:true}).first().waitFor();
      await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(250);
    };
    // One meeting folder per number of spoken lines, so each step shows the real interface.
    const status=count=>({state:'in_call',title:t.title,code:'synthetic-example',source:'meet',startedAt:start,joinedAt:start,
      stats:{speakers:[...new Set(speakers.slice(0,count))],utterances:count,audioSeconds:10+count*10,audioPeak:9000,captionsOn:true},recordingControl:{enabled:true}});
    for(let count=0;count<=4;count++){
      const id=`tutorial-live-${count}`,dir=app.seed(id,status(count),records.slice(0,count));
      await open(id,count?translated[count-1]:null);
      await shot(`live-${count}`);
      if(count===3){
        await box('live-row-1',page.getByText(source[0],{exact:true}).first());
        await box('live-row-1-translation',page.getByText(translated[0],{exact:true}).first());
      }
      if(count===4){
        const star=page.locator('.utterance-highlight').nth(1);
        await box('star',star);await star.click();await page.waitForTimeout(400);await shot('starred');
      }
      // Leave the page first so its polling never asks for the removed meeting.
      await page.goto('about:blank');fs.rmSync(dir,{recursive:true,force:true});
    }
    const id='tutorial-done';
    const dir=app.seed(id,{state:'done',title:t.title,code:'synthetic-example',source:'meet',startedAt:start,joinedAt:start,endedAt:'2026-12-03T02:01:00.000Z',
      stats:{speakers:[...new Set(speakers)],utterances:4,audioSeconds:60,audioPeak:9000,captionsOn:true},summaryJob:{state:'ready',provider:'agent'}},records);
    fs.writeFileSync(path.join(dir,'summary.md'),t.summary(records));
    const pcm=Buffer.alloc(60*16000*2);
    for(let i=0;i<pcm.length/2;i++)pcm.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*440/16000)*(1500+5500*Math.abs(Math.sin(i/9000)))),i*2);
    fs.writeFileSync(path.join(dir,'audio.wav'),Buffer.concat([createWavHeader({dataBytes:pcm.length}),pcm]));
    const draft=readMailDraft(dir);
    saveMailDraft(dir,{to:[],cc:[],bcc:[],subject:t.subject,body:t.mailBody,expectedRevision:null,sourceRevision:draft.sourceRevision},{actor:'agent'});

    await open(id,translated[0]);await shot('results');
    await box('notes-summary',page.getByText(en?'Meeting summary':'會議摘要',{exact:true}).first());
    const quote=page.locator(`button[aria-label*="${t.task}"]`).filter({hasText:t.quote}).first();
    await quote.scrollIntoViewIfNeeded();await shot('results-actions');await box('quote',quote);
    await quote.click();const locate=page.getByRole('dialog').getByRole('button',{name:t.locate,exact:true});
    await locate.waitFor();await shot('quote-dialog');await box('locate',locate);
    await locate.click();await page.locator('.source-located').first().waitFor();await shot('located');await box('located-row',page.locator('.source-located').first());
    const play=page.locator('button').filter({hasText:'00:35'}).first();
    await box('play-time',play);await play.click();
    await page.waitForFunction(()=>!document.getElementById('meeting-audio').paused);
    await box('player',page.locator('#audio-controls'));
    for(let i=0;i<5;i++){
      await page.evaluate(s=>{const a=document.getElementById('meeting-audio');a.muted=true;a.currentTime=s;},35.1+i);
      await page.waitForTimeout(150);await shot(`playing-${i}`);
    }
    await page.evaluate(()=>document.getElementById('meeting-audio').pause());

    await open(id,translated[0]);
    const mailTab=page.getByRole('button',{name:t.mail,exact:true}).first();await box('mail-tab',mailTab);
    await mailTab.click();const body=page.getByLabel(t.body,{exact:true});await body.waitFor();await body.scrollIntoViewIfNeeded();
    await shot('mail-0');await box('mail-body',body);
    await body.evaluate((e,n)=>{e.focus();e.setSelectionRange(0,n);},t.greeting.length);await shot('mail-select');
    const steps=10;await page.keyboard.press('Backspace');
    for(let i=0,at=0;i<steps;i++){
      const next=Math.round(t.edited.length*(i+1)/steps);await page.keyboard.insertText(t.edited.slice(at,next));at=next;
      await shot(`mail-type-${i}`);
    }
    const save=page.getByRole('button',{name:t.save,exact:true});await save.scrollIntoViewIfNeeded();await shot('mail-before-save');await box('mail-save',save);
    await save.click();await page.waitForTimeout(700);
    if(!readMailDraft(dir).draft.body.startsWith(t.edited))throw new Error('The edited draft was not saved');
    await shot('mail-saved');
    guard.assertClean();
    fs.writeFileSync(path.join(out,'boxes.json'),JSON.stringify({viewport:VIEWPORT,boxes},null,1));
    console.log(`Captured ${language}: ${fs.readdirSync(out).length} files`);
  }finally{await context.close();await app.close();}
}

const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  const results=await Promise.allSettled(['en','zh-TW'].map(l=>capture(browser,l)));
  const failed=results.filter(r=>r.status==='rejected');
  for(const f of failed)console.error(f.reason);
  if(failed.length)process.exitCode=1;
}finally{await browser.close();}
