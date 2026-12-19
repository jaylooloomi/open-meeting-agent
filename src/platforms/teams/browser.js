import {LANGUAGES,canonicalLanguage} from '../../workspace/meeting-preferences.js';
import path from 'node:path';
import {launchChrome, connectChrome} from '../../capture/chrome.js';
import {attachMeetingPanel, requestPanelStop} from '../../workspace/meeting-panel.js';
import {installTeamsCaptionTap} from './captions.js';
import {configureDevicePermissions} from '../../capture/device-policy.js';

async function clickVisible(locator) {
  const first=locator.first();
  if(await first.isVisible().catch(()=>false)) {await first.click({timeout:1500});return true;}
  return false;
}

// Read the meeting toolbar's total, which includes the local participant.
// A toolbar without a count, or conflicting counts, leaves attendance unknown.
export async function readTeamsParticipantCount(page){
  const label=/^(?:people|participants?|show participants?|roster|人員|與會者|參與者|顯示參與者|参加者|참가자)(?:\s|[（(:：\d]|$)/i;
  const buttons=page.getByRole('button',{name:label})
    .or(page.locator('#roster-button, [data-tid="roster-button"]')).filter({visible:true});
  if(await buttons.count()!==1)return null;
  const values=await buttons.evaluate(button=>[
    button.getAttribute('aria-label'),button.getAttribute('title'),button.innerText,
  ]);
  const counts=new Set();
  for(const value of values){
    const text=value?.normalize('NFKC').trim();
    if(!text)continue;
    const match=/^(\d+)$/.exec(text)||
      (label.test(text)&&/^[^\d]+?(\d+)\s*(?:人|位|people|participants?)?\s*\)?$/i.exec(text));
    if(match&&Number(match[1])>=1&&Number.isSafeInteger(Number(match[1])))counts.add(Number(match[1]));
  }
  return counts.size===1?[...counts][0]:null;
}

async function muteLocalDevices(page, camera=false) {
  await clickVisible(page.getByRole('button',{name:/^(Mute(?:\s|\(|$)|將麥克風靜音|關閉麥克風)/i}));
  for(const role of ['switch','checkbox']) {
    const mic=page.getByRole(role,{name:/^(Microphone|Mic|麥克風)$/i}).first();
    if(await mic.isVisible().catch(()=>false)) await mic.setChecked(false,{timeout:1500});
    if(camera) {
      const cam=page.getByRole(role,{name:/^(Camera|攝影機|相機)$/i}).first();
      if(await cam.isVisible().catch(()=>false)) await cam.setChecked(false,{timeout:1500});
    }
  }
  if(camera) await clickVisible(page.getByRole('button',{name:/^(Turn camera off|關閉攝影機|關閉相機)/i}));
}

// Limit automation to the requested meeting surface. Never fill sign-in fields.
export async function configureTeamsPage(page, {displayName, language='cmn-Hant-TW', listenOnly=false, wasInCall=false}={}) {
  const host=new URL(page.url()).hostname;
  if (host==='login.live.com' || host==='login.microsoftonline.com') return 'needs_login';
  if (!['teams.live.com','teams.microsoft.com','teams.cloud.microsoft'].includes(host)) return 'waiting_page';
  const leave=page.getByRole('button',{name:/^(Leave|離開|掛斷)(?:\s|[（(]|$)/i});
  if(await leave.first().isVisible().catch(()=>false)) {
    // Never click a toggle that would turn the microphone on.
    if (!page.__omDevicesPrepared || listenOnly) await muteLocalDevices(page,true);
    page.__omDevicesPrepared=true;
    if(!await page.locator('[data-tid="closed-caption-text"], [data-tid="closed-captions-renderer"]').count()) {
      if(!await clickVisible(page.locator('#closed-captions-button'))) {
        await clickVisible(page.getByRole('button',{name:/^(More|More actions|更多|其他)(\b|$)/i}));
        await clickVisible(page.getByRole('menuitem',{name:/Language and speech|語言和語音|語言與語音/i}));
        await clickVisible(page.getByRole('menuitem',{name:/Turn on live captions|Show live captions|開啟即時字幕|顯示即時字幕/i}));
      }
    }
    // Configure only the requested spoken language, then read back actual selection.
    const canonical=canonicalLanguage(language),definition=LANGUAGES[canonical];
    if(definition&&page.__omCaptionLanguage!==canonical&&(page.__omLanguageAttempts||0)<3&&Date.now()>=(page.__omLanguageRetryAt||0)){
      page.__omLanguageAttempts=(page.__omLanguageAttempts||0)+1;page.__omLanguageRetryAt=Date.now()+60000;
      const matches=value=>definition.teams.some(label=>String(value||'').replace(/\s+/g,' ').trim().toLowerCase()===label.toLowerCase())||[canonical,definition.caption].includes(value);
      if(await clickVisible(page.locator('[data-tid="closed-captions-settings-menu-trigger-button"]'))){
        await clickVisible(page.getByRole('menuitem',{name:/Language settings|語言設定/i}));
        const combo=page.getByRole('combobox',{name:/Meeting spoken language|會議口說語言|會議使用語言|口語/i}).first();
        if(await combo.isVisible().catch(()=>false)){
          const read=()=>combo.evaluate((el,codes)=>el.tagName==='SELECT'?(codes.includes(el.value)?el.value:el.selectedOptions[0]?.textContent):(codes.includes(el.getAttribute('data-value'))?el.getAttribute('data-value'):el.textContent),[canonical,definition.caption]).catch(()=>null);
          let selected=matches(await read());
          if(!selected){
            if(await combo.evaluate(el=>el.tagName==='SELECT')){
              const option=await combo.evaluate((el,{labels,codes})=>[...el.options].find(o=>labels.includes(o.textContent.trim())||codes.includes(o.value))?.value,{labels:definition.teams,codes:[canonical,definition.caption]});
              if(option!==undefined)selected=await combo.selectOption(option,{timeout:2000}).then(()=>true).catch(()=>false);
            }else{await combo.click();for(const label of definition.teams){if(await clickVisible(page.getByRole('option',{name:label,exact:true}))){selected=true;break;}}}
            if(selected)selected=await clickVisible(page.getByRole('button',{name:/^(Update|更新)$/i}));
          }
          if(selected&&matches(await read()))page.__omCaptionLanguage=canonical;
        }
      }
    }
    return 'in_call';
  }
  if(wasInCall){
    const ended=/^(?:(?:this |the )?(?:meeting|call) (?:has ended|ended)|you (?:have )?left the (?:meeting|call)|you (?:were|have been) removed from the meeting|會議已結束|通話已結束|您已離開會議|你已離開會議|会議が終了しました|모임이 종료되었습니다)[.!。]?$/i;
    for(const role of ['heading','alert','status','dialog']){
      const banner=page.getByRole(role).filter({hasText:ended});
      if(await banner.first().isVisible().catch(()=>false))return 'ended';
    }
    // A transient disappearance of the toolbar must neither stop recording nor rejoin.
    return 'waiting_page';
  }
  await clickVisible(page.getByRole('button',{name:/Continue on this browser|Continue in this browser|在此瀏覽器繼續|繼續使用此瀏覽器/i}));
  const join=page.getByRole('button',{name:/^(Join now|Join meeting|立即加入|加入會議)$/i}).first();
  if(await join.isVisible().catch(()=>false)) {
    const name=page.getByRole('textbox',{name:/name|姓名|名稱/i}).first();
    if(await name.isVisible().catch(()=>false) && displayName) await name.fill(displayName);
    await muteLocalDevices(page,true);
    page.__omDevicesPrepared=true;
    await join.click();return 'joining';
  }
  const text=await page.locator('body').innerText({timeout:1500}).catch(()=>'');
  if(/waiting.*(admit|join)|等候.*(允許|加入)|等待.*(允許|加入)/i.test(text)) return 'waiting_admission';
  if(/sign in|登入/i.test(text)) return 'needs_login';
  return 'waiting_page';
}

export async function startTeamsBrowser({config,url,onCaption,onState,signal,dir}) {
  let chrome, browser, panel, timer, stopped=false, running=false, wasInCall=false;
  const close=async()=>{stopped=true;panel?.dispose();clearInterval(timer);await browser?.close().catch(()=>{});await chrome?.close().catch(()=>{});};
  signal?.addEventListener('abort',()=>void close(),{once:true});
  try {
    chrome=await launchChrome({profileDir:path.join(config.profileDir,'teams-notetaker'),chromePath:config.chromePath,
      headless:config.headless,muteAudio:false});
    if(signal?.aborted){await close();throw new Error('Teams browser cancelled');}
    const connected=await connectChrome(chrome.cdpUrl);browser=connected.browser;
    if(signal?.aborted){await close();throw new Error('Teams browser cancelled');}
    const {context,page}=connected;
    if (config.listenOnly) for (const origin of ['https://teams.live.com','https://teams.microsoft.com','https://teams.cloud.microsoft']) {
      await configureDevicePermissions(browser, context, origin, true);
    }
    page.on('close',()=>{if(!stopped&&wasInCall)onState({state:'ended',reason:'browser_closed'});});
    if (dir) {
      try {
        panel = await attachMeetingPanel(page, {
          dir,
          origins: ['https://teams.live.com', 'https://teams.microsoft.com', 'https://teams.cloud.microsoft'],
          onAction(action) {
            if (action !== 'stop') throw new Error('Teams 採自動雙路記錄');
            requestPanelStop(dir);
          },
        });
      } catch { /* The optional panel must not interrupt native captions. */ }
    }
    await context.exposeBinding('__omTeamsCaption',(source,event)=>{
      const host=new URL(source.frame.url()).hostname;
      if(['teams.live.com','teams.microsoft.com','teams.cloud.microsoft'].includes(host)) onCaption(event);
    });
    await context.addInitScript(installTeamsCaptionTap);
    const tick=async()=>{
      if(stopped || running)return;running=true;
      try {
        const state=await configureTeamsPage(page,{displayName:config.displayName,language:config.captionLang,listenOnly:config.listenOnly,wasInCall});
        if(stopped)return;
        wasInCall||=state==='in_call';
        const participantCount=state==='in_call'?await readTeamsParticipantCount(page):null;
        if(!stopped)onState({state,url:page.url(),participantCount,captionLanguage:page.__omCaptionLanguage || 'unverified'});
      }
      catch(error){onState({state:'setup_retry',error:error.message});}
      finally{running=false;}
    };
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
    timer=setInterval(()=>void tick(),5000);await tick();
    return {close};
  } catch(error){await close();throw error;}
}
