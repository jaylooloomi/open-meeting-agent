(()=>{
  const $=id=>document.getElementById(id);
  const t=(text,values)=>window.DuckI18n.t(text,values);
  const enabled=$('cue-enabled'),aliases=$('cue-aliases'),suggest=$('cue-suggest'),web=$('cue-web'),save=$('cue-save');
  const card=$('cue-card'),sourceButton=$('cue-source');
  const muteButton=$('mute-meeting-cues');
  const mutePrefix='duck-meeting:mute-cues:';
  const mutableStates=new Set(['starting','launching','joining','waiting_login','selecting_account','waiting_admission','in_call']);
  const localMutes=new Set();
  let currentState;
  let audioContext,settingsBusy=false,events=[],dismissed=null,activeId=null,currentId,locateWhenReady=null;
  let seen=new Set(),initialized=false;
  const requested=new URLSearchParams(location.search).get('cue');
  const validNotification=()=>typeof Notification!=='undefined'&&Notification.permission==='granted';
  function isMuted(id){
    try{return localStorage.getItem(mutePrefix+id)==='1';}
    catch{return localMutes.has(id);}
  }
  function renderMute(){
    muteButton.hidden=!currentId||!mutableStates.has(currentState);
    const muted=!!currentId&&isMuted(currentId);
    muteButton.textContent=t(muted?'恢復本場點名提醒':'本場點名靜音');
  }
  muteButton.onclick=()=>{
    if(muteButton.hidden||!currentId)return;
    const muted=!isMuted(currentId);
    try{
      if(muted)localStorage.setItem(mutePrefix+currentId,'1');
      else localStorage.removeItem(mutePrefix+currentId);
    }catch{
      if(muted)localMutes.add(currentId);
      else localMutes.delete(currentId);
    }
    renderMute();
  };
  window.addEventListener('storage',event=>{
    if(event.key===mutePrefix+currentId||event.key===null)renderMute();
  });
  function href(event){
    const target=new URL(location.href);
    target.searchParams.set('id',event.meetingId);
    target.searchParams.set('cue',event.id);
    return target.href;
  }
  function ding(){
    if(audioContext?.state!=='running')return false;
    const tone=audioContext.createOscillator(),volume=audioContext.createGain();
    const at=audioContext.currentTime;
    tone.frequency.value=740;
    volume.gain.setValueAtTime(.12,at);
    volume.gain.exponentialRampToValueAtTime(.001,at+.24);
    tone.connect(volume);volume.connect(audioContext.destination);
    tone.start(at);tone.stop(at+.25);return true;
  }
  function notify(event){
    const show=()=>{
      if(isMuted(event.meetingId))return;
      try{
        const key='duck-meeting:notified-cues',seen=JSON.parse(localStorage.getItem(key)||'[]');
        if(seen.includes(event.id))return;
        localStorage.setItem(key,JSON.stringify([...seen.slice(-39),event.id]));
      }catch{/* The current page still deduplicates its polls. */}
      const sounded=ding();
      if(validNotification()){
        const notice=new Notification(t('有人在會議中點名你')+' · '+event.title,{body:event.source.speaker,tag:'duck-cue-'+event.id,silent:sounded,icon:'/assets/duck.svg'});
        notice.onclick=()=>{window.focus();location.assign(href(event));notice.close();};
      }
    };
    if(navigator.locks)void navigator.locks.request('duck-meeting:notify-cue',show).catch(()=>{});
    else show();
  }
  function render(){
    const event=events.find(item=>item.id===activeId)||events[0];
    card.hidden=!event||event.id===dismissed;
    if(card.hidden)return;
    if($('cue-heading').dataset.event!==event.id){
      resetPlayer();
      $('cue-heading').dataset.event=event.id;
      $('cue-heading').textContent=t('有人在會議中點名你')+' · '+event.title;
    }
    const quote=event.source.speaker+'：'+event.source.text;
    if($('cue-quote').textContent!==quote)$('cue-quote').textContent=quote;
    const link=$('cue-meeting');
    link.hidden=!event.meetingUrl;
    if(event.meetingUrl)link.href=event.meetingUrl;
    const state=event.state==='preparing'?t('正在準備建議回覆…'):event.state==='failed'?t('暫時無法準備建議回覆'):event.reply?.answer||'';
    if($('cue-reply').textContent!==state)$('cue-reply').textContent=state;
    const caveat=event.reply?.caveat||'';
    if($('cue-caveat').textContent!==caveat)$('cue-caveat').textContent=caveat;
    const list=$('cue-sources'),sources=event.reply?.sources||[],key=JSON.stringify(sources);
    if(list.dataset.key!==key){
      list.dataset.key=key;
      list.replaceChildren(...sources.map(source=>{
        const li=document.createElement('li'),anchor=document.createElement('a');
        anchor.href=source.url;anchor.textContent=source.title||source.url;
        anchor.target='_blank';anchor.rel='noopener';li.append(anchor);return li;
      }));
    }
    list.hidden=!sources.length;
  }
  function locate(event){
    if(currentId!==event.meetingId){locateWhenReady=event;selectMeeting(event.meetingId);return;}
    document.dispatchEvent(new CustomEvent('locate-note-source',{detail:{id:event.meetingId,source:event.source}}));
  }
  const player=$('cue-player'),audioStatus=$('cue-audio-status');
  function resetPlayer(){
    player.pause();player.removeAttribute('src');player.hidden=true;audioStatus.textContent='';
  }
  $('cue-audio').onclick=async()=>{
    const event=events.find(item=>item.id===activeId)||events[0];
    if(!event)return;
    player.src='/api/cues/audio?cue='+encodeURIComponent(event.id);
    player.hidden=false;
    try{await player.play();}catch{
      if($('cue-heading').dataset.event===event.id&&!card.hidden){
        resetPlayer();audioStatus.textContent=t('這段錄音尚未可回聽，請稍後再試。');
      }
    }
  };
  $('cue-test').onclick=async()=>{
    try{
      audioContext||=new AudioContext();
      await audioContext.resume();
      $('cue-settings-feedback').textContent=ding()?t('已播放提醒音'):t('暫時無法播放提醒音');
    }catch{$('cue-settings-feedback').textContent=t('暫時無法播放提醒音');}
  };
  sourceButton.onclick=()=>{const event=events.find(item=>item.id===activeId)||events[0];if(event)locate(event);};
  $('cue-dismiss').onclick=()=>{resetPlayer();dismissed=(events.find(item=>item.id===activeId)||events[0])?.id;activeId=null;render();};
  document.addEventListener('workspace-rendered',({detail})=>{
    currentId=detail.id;
    currentState=detail.status?.state;
    renderMute();
    if(locateWhenReady?.meetingId!==currentId)return;
    const event=locateWhenReady;
    locateWhenReady=null;
    queueMicrotask(()=>locate(event));
  });
  document.addEventListener('workspace-empty',()=>{currentId=null;renderMute();});
  document.addEventListener('ui-language-change',()=>{delete $('cue-heading').dataset.event;render();renderMute();});
  const stream=new EventSource('/api/cues/stream');
  stream.onmessage=({data})=>{
    events=JSON.parse(data);
    if(initialized){
      for(const event of [...events].reverse()){
        if(!seen.has(event.id)){activeId=null;notify(event);}
      }
    }
    seen=new Set(events.map(event=>event.id));
    initialized=true;
    if(requested&&!activeId&&events.some(event=>event.id===requested)&&dismissed!==requested)activeId=requested;
    render();
  };
  async function settings(write=false){
    if(settingsBusy)return;
    settingsBusy=true;
    enabled.disabled=aliases.disabled=suggest.disabled=web.disabled=save.disabled=true;
    try{
      const response=await fetch('/api/cues/settings',write?{method:'PUT',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({enabled:enabled.checked,aliases:aliases.value.split(/[,，、]/).map(name=>name.trim()).filter(Boolean),suggest:suggest.checked,web:web.checked})}:undefined);
      if(!response.ok)throw Error();
      const value=await response.json();
      enabled.checked=value.enabled;aliases.value=value.aliases.join(', ');suggest.checked=value.suggest;web.checked=value.web;
      $('cue-settings-feedback').textContent=write?t('已儲存點名設定'):'';
    }catch{$('cue-settings-feedback').textContent=t('無法讀取或儲存點名設定');}
    finally{settingsBusy=false;enabled.disabled=aliases.disabled=suggest.disabled=web.disabled=save.disabled=false;}
  }
  $('open-settings').addEventListener('click',()=>void settings());
  save.onclick=()=>{
    try{audioContext||=new AudioContext();void audioContext.resume().catch(()=>{});}catch{/* No local audio output. */}
    void settings(true);
  };
  $('cue-desktop').onclick=async()=>{
    try{
      const allowed=typeof Notification!=='undefined'&&await Notification.requestPermission()==='granted';
      $('cue-settings-feedback').textContent=t(allowed?'已允許桌面通知':'尚未允許桌面通知');
    }catch{$('cue-settings-feedback').textContent=t('尚未允許桌面通知');}
  };
  function unlockSound(){
    try{audioContext||=new AudioContext();void audioContext.resume().catch(()=>{});}catch{/* Browser notification remains available. */}
  }
  document.addEventListener('pointerdown',unlockSound,{once:true});
  document.addEventListener('keydown',unlockSound,{once:true});
})();
