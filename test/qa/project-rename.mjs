import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {fixture,consoleGuard} from './harness.js';
const app=await fixture();let browser;
try {
 app.seed('rename-check',{state:'done',title:'Synthetic rename check'});
 browser=await chromium.launch({channel:'chrome',headless:true});
 for(const width of [1440,960,720,390]) for(const theme of ['light','dark']) {
 const page=await browser.newPage({viewport:{width,height:960}});const guard=consoleGuard(page);
 await page.goto(app.url+'/?id=rename-check');await page.locator('.brand-title').waitFor();
 await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;},theme);
 assert.match(await page.title(),/open-meeting-agent/);assert.equal(await page.locator('.brand-title').textContent(),'Open Meeting Agent');
 const bounds=await page.locator('.brand-title').evaluate(el=>{const r=el.getBoundingClientRect(),s=el.closest('.sidebar').getBoundingClientRect();return {inside:r.right<=s.right+1,fit:el.scrollWidth<=el.clientWidth+1,versionClear:r.bottom<=document.querySelector('.brand-version').getBoundingClientRect().top+1};});
 assert.ok(bounds.inside&&bounds.fit&&bounds.versionClear,`brand fits at ${width} ${theme}`);guard.assertClean();await page.close();console.log(`PASS brand: ${width}px ${theme}`);
 }
}finally{await browser?.close();await app.close();}
