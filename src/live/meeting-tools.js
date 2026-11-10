(()=>{
  const $=id=>document.getElementById(id);
  const text=(key)=>window.DuckI18n.t(key);
  const calendar=$('calendar-dialog'),catchUp=$('catch-up-dialog');
  const calendarFeedback=$('calendar-feedback'),catchFeedback=$('catch-up-feedback');
  let currentId=null,calendarConnected=false,launching=false,calendarUpdating=false,catchRevision=0;
  let reminded=new Set();
  try{reminded=new Set(JSON.parse(sessionStorage.getItem('duck-calendar-reminded')||'[]'));}catch{}
  const request=async(url,input)=>{
    const response=await fetch(url,input===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
    const value=await response.json();
    if(!response.ok)throw Error(value.error||'request_failed');
    return value;
  };
  for(const button of document.querySelectorAll('[data-close-meeting-tool]'))button.onclick=()=>button.closest('dialog').close();
  async function launch(urls,feedback){
    if(launching)return false;
    launching=true;
    feedback.textContent=text('正在啟動記錄…');
    try{
      const result=await request('/api/meetings/join',{urls});
      feedback.textContent=result.error?text('部分會議未能啟動，請查看會議清單。'):text('已啟動。請留意 Chrome 是否需要登入或等待放行。');
      document.dispatchEvent(new CustomEvent('online-meeting-started',{detail:{id:result.ids[0]}}));
      return true;
    }catch(error){
      feedback.textContent=text('無法開始記錄。請確認連結、場次上限及錄音狀態。')+' ('+error.message+')';
      return false;
    }finally{launching=false;}
  }
  const form=$('online-meeting-form');
  form.onsubmit=async event=>{
    event.preventDefault();
    const input=$('online-meeting-links'),button=form.querySelector('button[type=submit]');
    button.disabled=true;
    try{if(await launch(input.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean),$('online-meeting-feedback')))input.value='';}
    finally{button.disabled=false;}
  };
  function reminders(events){
    const now=Date.now();
    const due=events.find(event=>{
      const starts=Date.parse(event.startsAt);
      return starts>=now&&starts-now<=300000&&!reminded.has(event.id+event.startsAt);
    });
    if(!due)return;
    reminded.add(due.id+due.startsAt);
    try{sessionStorage.setItem('duck-calendar-reminded',JSON.stringify([...reminded].slice(-100)));}catch{}
    const message=text('會議即將開始')+' · '+due.title;
    const banner=$('calendar-reminder');
    banner.textContent=message;banner.hidden=false;
    if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
      const alert=new Notification(message,{tag:'duck-calendar-'+due.id,icon:'/assets/duck.svg'});
      alert.onclick=()=>{window.focus();if(!calendar.open)calendar.showModal();void loadCalendar();alert.close();};
    }
  }
  async function loadCalendar(){
    if(calendarUpdating)return;
    calendarUpdating=true;
    try{
      const status=await request('/api/calendar');
      calendarConnected=status.connected;
      $('calendar-connect').hidden=!status.configured||status.connected;
      $('calendar-disconnect').hidden=$('calendar-refresh').hidden=!status.connected;
      if(status.connected)$('calendar-consent').hidden=true;
      if(!status.connected){
        $('calendar-events').replaceChildren();
        calendarFeedback.textContent=text(status.configured?'首次使用請連結 Google 日曆。':'尚未設定 Google 日曆 OAuth 用戶端。');
        return;
      }
      const {events}=await request('/api/calendar/events');
      const rows=events.map(event=>{
        const row=document.createElement('li'),label=document.createElement('span'),button=document.createElement('button');
        label.textContent=new Date(event.startsAt).toLocaleString(document.documentElement.lang)+' · '+event.title;
        button.type='button';button.textContent=text('開始記錄');
        button.onclick=async()=>{button.disabled=true;if(await launch([event.url],calendarFeedback))calendar.close();else button.disabled=false;};
        row.append(label,button);return row;
      });
      if(calendar.open||!$('calendar-events').childElementCount)$('calendar-events').replaceChildren(...rows);
      calendarFeedback.textContent=rows.length?'':text('未來七天沒有包含會議連結的活動。');
      reminders(events);
    }catch{calendarFeedback.textContent=text('讀取行事曆失敗，請重新讀取或重新授權。');}
    finally{calendarUpdating=false;}
  }
  $('open-calendar').onclick=()=>{$('calendar-reminder').hidden=true;calendar.showModal();void loadCalendar();};
  $('calendar-refresh').onclick=loadCalendar;
  $('calendar-connect').onclick=async()=>{
    try{
      const {url}=await request('/api/calendar/authorize',{});
      const link=$('calendar-consent');link.href=url;link.hidden=false;link.focus();
    }catch{calendarFeedback.textContent=text('無法開始 Google 授權。');}
  };
  $('calendar-disconnect').onclick=async()=>{
    try{await request('/api/calendar/disconnect',{});$('calendar-consent').hidden=true;$('calendar-reminder').hidden=true;await loadCalendar();}
    catch{calendarFeedback.textContent=text('解除連結失敗。');}
  };
  void loadCalendar();
  setInterval(()=>{if(calendarConnected||calendar.open)void loadCalendar();},60000);

  function bookmark(){
    try{return localStorage.getItem('duck-catch-up:'+currentId);}catch{return null;}
  }
  function sourceLink(id,source){
    const button=document.createElement('button');
    button.type='button';button.textContent=text('看原句');
    button.onclick=()=>{
      catchUp.close();
      document.dispatchEvent(new CustomEvent('locate-note-source',{detail:{id,source}}));
    };
    return button;
  }
  const categories={summary:'摘要',decision:'決議',action:'待辦',question:'待確認'};
  async function loadCatchUp(summarize=false){
    const id=currentId,revision=++catchRevision,range=$('catch-up-range').value;
    if(!id)return;
    $('catch-up-summarize').disabled=true;
    catchFeedback.textContent=text(summarize?'Agent 正在整理此段…':'正在讀取逐字稿…');
    try{
      const data=await request('/api/catch-up',{id,minutes:range==='bookmark'?5:Number(range),since:range==='bookmark'?bookmark():null,summarize});
      if(revision!==catchRevision||id!==currentId)return;
      const items=summarize?data.items:data.records;
      $('catch-up-items').replaceChildren(...items.map(item=>{
        const source=item.source||item,row=document.createElement('li'),content=document.createElement('span');
        const label=item.category?text(categories[item.category]):item.mention?text('點名提醒'):item.marked?text('重點'):'';
        content.textContent=[label,new Date(source.time).toLocaleTimeString(),source.speaker,item.text].filter(Boolean).join(' · ');
        row.append(content,sourceLink(id,source));return row;
      }));
      catchFeedback.textContent=text(!items.length?(summarize?'沒有可確認的整理項目。':'這段時間沒有逐字稿。'):data.truncated?'顯示此範圍最後 100 段。':'');
      $('catch-up-summarize').disabled=!data.records.length;
    }catch{
      if(revision!==catchRevision)return;
      catchFeedback.textContent=text(summarize?'Agent 暫時無法整理，請確認 CLI 已登入。':'暫時無法讀取回顧。');
      $('catch-up-summarize').disabled=false;
    }
  }
  $('open-catch-up').onclick=()=>{
    const mark=bookmark();
    $('catch-up-range').querySelector('[value=bookmark]').hidden=!mark;
    $('catch-up-range').value=mark?'bookmark':'5';
    $('catch-up-mark').hidden=document.body.dataset.meetingState!=='in_call';
    $('catch-up-items').replaceChildren();
    catchUp.showModal();void loadCatchUp();
  };
  $('catch-up-range').onchange=()=>loadCatchUp();
  $('catch-up-summarize').onclick=()=>loadCatchUp(true);
  $('catch-up-mark').onclick=()=>{
    try{
      localStorage.setItem('duck-catch-up:'+currentId,new Date().toISOString());
      $('catch-up-range').querySelector('[value=bookmark]').hidden=false;
      catchFeedback.textContent=text('已標記暫離時間。');
    }catch{catchFeedback.textContent=text('無法儲存暫離時間。');}
  };
  document.addEventListener('workspace-rendered',({detail})=>{
    if(currentId!==detail.id&&catchUp.open){catchRevision++;catchUp.close();}
    currentId=detail.id;
    $('open-catch-up').disabled=!currentId;
  });
})();
