(()=>{
  const $=id=>document.getElementById(id);
  const text=(key)=>window.DuckI18n.t(key);
  const catchUp=$('catch-up-dialog');
  const catchFeedback=$('catch-up-feedback');
  const quickButton=$('open-quick-catch-up'),quickPanel=$('quick-catch-up');
  const quickItems=$('quick-catch-up-items'),quickFeedback=$('quick-catch-up-feedback');
  let quickRequest=null;
  let currentId=null,launching=false,catchRevision=0;
  const request=async(url,input)=>{
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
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
  function bookmark(){
    try{return localStorage.getItem('duck-catch-up:'+currentId);}catch{return null;}
  }
  function sourceLink(id,source){
    const button=document.createElement('button');
    button.type='button';button.textContent=text('看原句');
    button.onclick=()=>{
      if(catchUp.open)catchUp.close();
      document.dispatchEvent(new CustomEvent('locate-note-source',{detail:{id,source}}));
    };
    return button;
  }
  function closeQuickCatchUp(){
    quickRequest=null;
    quickPanel.hidden=true;
    quickButton.setAttribute('aria-expanded','false');
    quickItems.replaceChildren();
    quickFeedback.textContent='';
  }
  quickButton.onclick=async()=>{
    if(!quickPanel.hidden){closeQuickCatchUp();return;}
    const id=currentId;
    if(!id)return;
    const pending={};
    quickRequest=pending;
    quickPanel.hidden=false;
    quickButton.setAttribute('aria-expanded','true');
    quickFeedback.textContent=text('正在讀取逐字稿…');
    try{
      const data=await request('/api/catch-up',{id,minutes:5});
      if(quickRequest!==pending)return;
      const prioritized=data.records.filter(item=>item.marked||item.mention).slice(-3);
      const remaining=3-prioritized.length;
      const recent=remaining?data.records.filter(item=>!prioritized.includes(item)).slice(-remaining):[];
      const selected=[...prioritized,...recent].sort((a,b)=>a.index-b.index);
      for(const item of selected){
        const row=document.createElement('li'),content=document.createElement('span');
        const label=item.mention?text('點名提醒'):item.marked?text('重點'):'';
        content.textContent=[label,item.speaker,item.text].filter(Boolean).join(' · ');
        row.append(content,sourceLink(id,item));
        quickItems.append(row);
      }
      quickFeedback.textContent=selected.length?'':text('這段時間沒有逐字稿。');
    }catch{
      if(quickRequest===pending)quickFeedback.textContent=text('暫時無法讀取回顧。');
    }
  };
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
    if(currentId!==detail.id){
      if(catchUp.open){catchRevision++;catchUp.close();}
      closeQuickCatchUp();
    }
    currentId=detail.id;
    quickButton.disabled=!currentId;
    $('open-catch-up').disabled=!currentId;
  });
  document.addEventListener('workspace-empty',()=>{
    currentId=null;
    quickButton.disabled=true;
    closeQuickCatchUp();
  });
})();
