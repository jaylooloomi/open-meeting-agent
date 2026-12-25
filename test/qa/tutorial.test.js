import test from 'node:test';
import assert from 'node:assert/strict';
import {browserCase,record} from './harness.js';

const open=async(page,app,{theme='dark',language='zh-TW'}={})=>{
  app.seed('tutorial-active',{state:'in_call'},[record('會議持續記錄')]);
  await page.addInitScript(([t,l])=>{localStorage.setItem('duck-meeting:theme',t);localStorage.setItem('duck-meeting:ui-language',l);},[theme,language]);
  await page.goto(app.url+'/?id=tutorial-active&secondary=none');
  await page.locator('#open-tutorial').click();
  await page.locator('#tutorial-chapters button').nth(5).waitFor();
};
const playing=page=>page.waitForFunction(()=>{const v=document.getElementById('tutorial-video');return !v.paused&&!v.muted&&v.currentTime>.2;});

for(const theme of ['light','dark'])for(const width of [390,1280])test(`Tutorial modal ${theme} ${width}`,{timeout:30000},t=>browserCase(t,async({page,app,dir})=>{
  await open(page,app,{theme});
  const url=page.url(),button=page.getByRole('button',{name:'操作教學',exact:true}),dialog=page.getByRole('dialog',{name:'操作教學',exact:true}),video=page.locator('#tutorial-video');
  await playing(page);
  for(const box of [await dialog.boundingBox(),await video.boundingBox(),await page.locator('#tutorial-chapters').boundingBox()]){
    assert.ok(box.x>=0&&box.x+box.width<=width+1);assert.ok(box.y>=0&&box.y+box.height<=845);
  }
  assert.equal(await dialog.evaluate(el=>el.scrollHeight>el.clientHeight+1),false);
  const edges=[await dialog.boundingBox(),await page.locator('#tutorial-chapters').boundingBox()].map(box=>box.y+box.height);
  assert.ok(edges[0]-edges[1]<4,'No empty space below the chapters');
  const low=await page.locator('#tutorial-chapters button').evaluateAll(items=>{
    const rgb=s=>s.match(/[\d.]+/g).map(Number),lum=c=>c.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
    return items.map(el=>{const c=getComputedStyle(el),a=lum(rgb(c.color)),b=lum(rgb(c.backgroundColor));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);}).filter(ratio=>ratio<4.5);
  });
  assert.deepEqual(low,[]);
  await page.screenshot({path:dir+'/tutorial.png'});
  await page.getByRole('button',{name:'關閉教學',exact:true}).click();
  assert.equal(await dialog.isVisible(),false);assert.equal(await video.getAttribute('src'),null);assert.equal(page.url(),url);
  assert.equal((await (await page.request.get(app.url+'/api/transcript?id=tutorial-active')).json()).status.state,'in_call');
  await button.click();await page.locator('#tutorial-chapters button').first().focus();await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!document.getElementById('tutorial-dialog').open);
  assert.equal(await video.getAttribute('src'),null);assert.equal(await video.evaluate(v=>v.paused),true);
  assert.equal(await button.evaluate(el=>document.activeElement===el),true);
},{viewport:{width,height:844}}));

for(const [language,file,first] of [['zh-TW','zh-TW','貼上連結'],['en','en','Paste a link'],['ja','en','Paste a link'],['ko','en','Paste a link']])test(`Tutorial uses the ${file} video for the ${language} interface`,{timeout:30000},t=>browserCase(t,async({page,app})=>{
  await open(page,app,{language});await playing(page);
  assert.ok((await page.locator('#tutorial-video').getAttribute('src')).endsWith(`-${file}.mp4`));
  assert.equal(await page.locator('#tutorial-chapters button').first().textContent(),'0:00'+first);
}));

test('Tutorial chapters seek and the video stops at the end',{timeout:30000},t=>browserCase(t,async({page,app})=>{
  await open(page,app);await playing(page);
  const item=page.locator('#tutorial-chapters button').nth(4),start=Number(await item.getAttribute('data-start'));
  await item.click();
  await page.waitForFunction(s=>{const v=document.getElementById('tutorial-video');return !v.seeking&&v.currentTime>=s&&v.currentTime<s+5;},start);
  await page.waitForFunction(()=>document.querySelectorAll('#tutorial-chapters button')[4].getAttribute('aria-current')==='true');
  assert.equal(await page.locator('#tutorial-chapters [aria-current]').count(),1);
  await page.locator('#tutorial-video').evaluate(v=>{v.currentTime=v.duration-.4;});
  await page.waitForFunction(()=>document.getElementById('tutorial-video').ended);
  const state=await page.locator('#tutorial-video').evaluate(v=>({paused:v.paused,loop:v.loop,atEnd:v.currentTime>=v.duration-.1}));
  assert.deepEqual(state,{paused:true,loop:false,atEnd:true});
}));

test('Tutorial files are served locally with range support',{timeout:20000},t=>browserCase(t,async({app})=>{
  const base=app.url+'/assets/tutorial/',video=base+'open-meeting-agent-tutorial-en.mp4';
  const part=await fetch(video,{headers:{Range:'bytes=100-199'}});
  assert.equal(part.status,206);assert.equal(part.headers.get('content-type'),'video/mp4');assert.equal((await part.arrayBuffer()).byteLength,100);
  assert.equal((await fetch(video,{headers:{Range:'bytes=999999999-'}})).status,416);
  assert.equal((await fetch(base+'open-meeting-agent-tutorial-zh-TW.jpg')).headers.get('content-type').startsWith('image/jpeg'),true);
  assert.equal((await fetch(base+'missing.mp4')).status,404);assert.equal((await fetch(app.url+'/tutorial.html')).status,404);
}));
