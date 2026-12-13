import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';

const root=path.resolve('.'),proof=path.join(root,'test/.tmp/readme-proof');fs.mkdirSync(proof,{recursive:true});
const sources=['README.md','README.zh-TW.md','README.en.md'];
for(const file of sources){
  const md=fs.readFileSync(file,'utf8');
  if(file!=='README.en.md') for(const alt of ['Community license','Latest GitHub release','Windows 10/11 x64','Codex, Claude Code and Antigravity','Interface languages: 繁體中文, English, 日本語, 한국어','Windows installer workflow']) {
    assert.ok(md.includes(`alt="${alt}"`),`${file} must retain the original badge: ${alt}`);
  }

  if(file!=='README.en.md') {
    const badgeRow=md.match(/<p align="center"><a href="LICENSE">[\s\S]*?<\/p>/)?.[0];
    assert.ok(badgeRow,'badges share one paragraph');
    assert.equal((badgeRow.match(/<img /g)||[]).length,6,'all six badges share the same row');
    assert.ok(!/<br\b/.test(badgeRow),'no forced badge line breaks');
  }
  assert.ok(!md.includes('docs/images/workspace-v0.3.8'),'stale screenshot reference');
  for(const match of md.matchAll(/(?:\]\(|(?:href|src)=")([^\s"<>)]*)/g)){
    const target=match[1];if(!target||target.startsWith('#')||/^[a-z]+:/i.test(target))continue;
    const dest=path.resolve(root,decodeURIComponent(target.split('#')[0]));
    assert.ok(dest.startsWith(root+path.sep),`path outside repository: ${target}`);
    assert.ok(fs.existsSync(dest),`broken relative link in ${file}: ${target}`);
  }
}
const github=await fetch('https://github.com/jaylooloomi/open-meeting-agent');assert.equal(github.status,200);
const githubHTML=await github.text();
const styles=[...githubHTML.matchAll(/<link\b[^>]*>/g)].map(m=>m[0]).filter(tag=>/rel=["']stylesheet["']/.test(tag)).join('\n');
assert.ok(styles.includes('githubassets.com'),'use actual GitHub CSS');
const rendered={};
for(const file of sources){
  const response=await fetch('https://api.github.com/markdown',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/vnd.github+json'},body:JSON.stringify({text:fs.readFileSync(file,'utf8'),mode:'gfm',context:'jaylooloomi/open-meeting-agent'})});
  assert.equal(response.status,200);rendered[file]=await response.text();
  fs.writeFileSync(path.join(proof,file+'.html'),rendered[file]);
}
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),file=url.pathname.slice(1)||'README.md';
  if(rendered[file])return res.writeHead(200,{'content-type':'text/html; charset=utf-8'}).end(`<!doctype html><html lang="${file.includes('zh-TW')?'zh-Hant':'en'}" data-color-mode="dark" data-dark-theme="dark"><head><meta name="viewport" content="width=device-width,initial-scale=1">${styles}<style>body{margin:0}.markdown-body{box-sizing:border-box;max-width:980px;margin:auto;padding:32px}@media(max-width:767px){.markdown-body{padding:16px}}</style></head><body><article class="markdown-body">${rendered[file]}</article></body></html>`);
  const local=path.resolve(root,file);if(!local.startsWith(root+path.sep)||!fs.existsSync(local)){res.writeHead(404).end();return;}
  res.writeHead(200,{'content-type':file.endsWith('.png')?'image/png':file.endsWith('.svg')?'image/svg+xml':'text/plain'});fs.createReadStream(local).pipe(res);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url=`http://127.0.0.1:${server.address().port}`;let browser;
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const file of sources)for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.route('**/favicon.ico',r=>r.fulfill({status:204}));
    await page.goto(`${url}/${file}`,{waitUntil:'networkidle'});
    await page.waitForFunction(()=>[...document.images].every(img=>img.complete&&img.naturalWidth>0));
    assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(width>=1000&&file!=='README.en.md') {
      const positions=await page.locator('article p').filter({has:page.locator('img[alt="Community license"]')}).locator('img').evaluateAll(imgs=>imgs.map(i=>i.getBoundingClientRect().top));
      assert.equal(positions.length,6);assert.ok(Math.max(...positions)-Math.min(...positions)<=1,'all six badges render on one desktop row');
    }
    for(const image of await page.locator('article img').all()){
      const bounds=await image.boundingBox();assert.ok(bounds.width<=width&&bounds.x>=0,'image remains inside mobile viewport');
    }
    await page.screenshot({path:path.join(proof,`${file}-${width}.png`),fullPage:true});
    console.log(`PASS ${file}: ${width}px, images loaded, no horizontal overflow or console errors`);
    await page.close();
  }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
