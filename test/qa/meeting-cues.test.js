import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {browserCase,record,defer} from './harness.js';
import {WavWriter} from '../../src/capture/audio/wav-writer.js';
import {matchesCue,saveCuePreferences} from '../../src/workspace/meeting-cues.js';

test('direct questions detect names and ignore self or third-person mentions',()=>{
 const names=['Arthur Wang','小王'];
 assert.ok(matchesCue({speaker:'Emma',text:'Arthur Wang, can you check this?'},names));
 assert.ok(matchesCue({speaker:'Emma',text:'請小王補充一下。'},names));
 assert.ok(!matchesCue({speaker:'Emma',text:'I sent the file to Arthur Wang.'},names));
 assert.ok(!matchesCue({speaker:'Arthur Wang',text:'Arthur Wang, can you check this?'},names));
 assert.ok(!matchesCue({speaker:'Emma',text:'Arthur Wanger, can you check this?'},names));
});

test('verified name triggers one cue across draft and final text, with local navigation and agent suggestion',{timeout:30000},async t=>{
 const requests=[],entered=defer(),release=defer();
 const cueRun=async(provider,prompt,options)=>{
   requests.push({provider,prompt,webSearch:options.webSearch});entered.resolve();
   await release.promise;
   return {answer:'可以，我先確認清單再回覆。',caveat:'期限尚未確認。',sources:[{title:'未允許搜尋的來源',url:'https://example.com/'}]};
 };
 await browserCase(t,async({page,app})=>{
   const joinedAt=new Date(Date.now()-3000).toISOString();
   const dir=app.seed('cue-test',{state:'in_call',joinedAt,auth:{identityVerified:true,displayName:'Arthur Wang'}},[]);
   const wav=new WavWriter(path.join(dir,'audio.wav'));
   wav.write(Buffer.alloc(32000*30,20));wav.close();
   await page.addInitScript(()=>{
     window.testDings=0;
     const start=OscillatorNode.prototype.start;
     OscillatorNode.prototype.start=function(...args){window.testDings++;return start.apply(this,args);};
     window.testNotices=[];
     window.Notification=class {
       static permission='granted';
       constructor(title,options){window.testNotices.push({title,tag:options.tag});}
     };
   });
   app.seed('other',{state:'done'},[record('另一場會議內容','Ryan')]);
   await page.goto(app.url+'/?id=other&secondary=none');
   await page.getByRole('button',{name:'設定',exact:true}).click();
   const settings=page.getByRole('dialog',{name:'工作台設定'});
   await settings.getByRole('checkbox',{name:'開啟點名提醒'}).check();
   await settings.getByRole('checkbox',{name:'被點名時自動準備建議回覆'}).check();
   await settings.getByRole('button',{name:'儲存點名設定'}).click();
   await settings.getByText('已儲存點名設定',{exact:true}).waitFor();
   assert.equal(await settings.getByRole('textbox',{name:'暱稱或備用姓名'}).inputValue(),'');
   await settings.getByRole('button',{name:'關閉設定'}).click();
   const at=new Date().toISOString();
   const text='Arthur Wang，你能幫忙確認嗎？';
   const draft=record(text,'Emma',at);
   fs.writeFileSync(path.join(dir,'live.json'),JSON.stringify({pending:[draft]}));
   try{
     await entered.promise;
     const card=page.getByRole('region',{name:'點名提醒'});
     await card.getByText('Emma：'+text,{exact:true}).waitFor();
     await card.getByText('正在準備建議回覆…',{exact:true}).waitFor();
     await page.waitForFunction(()=>window.testNotices.length===1&&window.testDings===1);
     await card.getByRole('button',{name:'回聽點名片段'}).click();
     await page.waitForFunction(()=>{const audio=document.getElementById('cue-player');return !audio.paused&&audio.currentTime>0;});
     const final=record(text+' 有更新。','Emma',at);
     fs.writeFileSync(path.join(dir,'transcript.jsonl'),JSON.stringify(final)+'\n');
     fs.writeFileSync(path.join(dir,'live.json'),JSON.stringify({pending:[]}));
     await card.getByText('Emma：'+final.text,{exact:true}).waitFor();
     release.resolve();
     await card.getByText('可以，我先確認清單再回覆。',{exact:true}).waitFor();
     assert.equal(requests.length,1);
     assert.equal(requests[0].webSearch,false);
     assert.match(requests[0].prompt,/Arthur Wang/);
     assert.equal(await page.evaluate(()=>window.testNotices.length),1);
     assert.equal(await card.getByRole('link',{name:'未允許搜尋的來源'}).count(),0);
     await card.getByRole('button',{name:'看原句'}).click();
     await page.waitForURL(url=>url.searchParams.get('id')==='cue-test');
     await page.waitForFunction(value=>[...document.getElementsByClassName('source-located')].some(el=>el.textContent.includes(value)),final.text);
   }finally{release.resolve();}
 },{cueRun});
});

test('Muting one meeting keeps its mention card and allows alerts in another meeting',{timeout:30000},async t=>{
  await browserCase(t,async({page,app,ui})=>{
    saveCuePreferences(app.home,{enabled:true,aliases:['Arthur Wang'],suggest:false,web:false});
    const first=app.seed('muted');
    const second=app.seed('other-live');
    await page.addInitScript(()=>{
      window.alerts=[];
      const start=OscillatorNode.prototype.start;
      OscillatorNode.prototype.start=function(...args){window.alerts.push('sound');return start.apply(this,args);};
      window.Notification=class {
        static permission='granted';
        constructor(){window.alerts.push('desktop');}
      };
    });
    await ui.open(app,'?id=muted');
    await page.getByRole('button',{name:'本場點名靜音'}).click();
    const unmute=page.getByRole('button',{name:'恢復本場點名提醒'});
    await unmute.waitFor();
    await page.reload();
    await unmute.waitFor();
    const mention=(dir,text)=>fs.writeFileSync(path.join(dir,'live.json'),JSON.stringify({
      pending:[record('Arthur Wang，你能確認'+text+'嗎？','Emma',new Date().toISOString())],
    }));
    // A click after reload unlocks browser audio for the next alert.
    await page.getByRole('heading',{level:1}).click();
    mention(first,'第一項');
    const card=page.getByRole('region',{name:'點名提醒'});
    await card.getByText(/第一項/).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.alerts),[]);
    mention(second,'第二項');
    await card.getByText(/第二項/).waitFor();
    await page.waitForFunction(()=>window.alerts.length===2);
    assert.deepEqual(await page.evaluate(()=>window.alerts),['sound','desktop']);
    await unmute.click();
    await page.getByRole('button',{name:'本場點名靜音'}).waitFor();
    mention(first,'第三項');
    await card.getByText(/第三項/).waitFor();
    await page.waitForFunction(()=>window.alerts.length===4);
  });
});
