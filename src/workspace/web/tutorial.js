// Tutorial video. The narration is in Chinese or English; other interface languages use English.
(() => {
  const dialog=document.getElementById('tutorial-dialog');
  const video=document.getElementById('tutorial-video');
  const chapters=document.getElementById('tutorial-chapters');
  const button=document.getElementById('open-tutorial');
  const base='/assets/tutorial/';
  let times;
  const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function mark(){
    const now=[...chapters.children].findLast(item=>video.currentTime>=Number(item.dataset.start)-.05);
    for(const item of chapters.children){if(item===now)item.setAttribute('aria-current','true');else item.removeAttribute('aria-current');}
  }
  function jump(start){
    const seek=()=>{video.currentTime=start;};
    if(video.readyState)seek();else video.addEventListener('loadedmetadata',seek,{once:true});
    video.play().catch(()=>{});
  }
  async function showChapters(language){
    chapters.replaceChildren();
    try{
      if(!times){const response=await fetch(base+'chapters.json');if(!response.ok)return;times=await response.json();}
    }catch{return;} // The video still works without chapter buttons.
    if(!dialog.open)return;
    chapters.lang=language;
    chapters.replaceChildren(...times[language].map(({start,title})=>{
      const item=document.createElement('button'),time=document.createElement('time');
      item.type='button';item.dataset.start=start;time.textContent=clock(start);item.append(time,title);
      item.addEventListener('click',()=>jump(start));return item;
    }));
    mark();
  }
  button.addEventListener('click',()=>{
    if(dialog.open)return;
    const language=window.DuckI18n.language==='zh-TW'?'zh-TW':'en',file=base+'open-meeting-agent-tutorial-'+language;
    video.poster=file+'.jpg';video.src=file+'.mp4';
    dialog.showModal();document.getElementById('close-tutorial').focus();
    void showChapters(language);
    video.play().catch(()=>{}); // If the browser blocks sound, the poster and controls stay available.
  });
  video.addEventListener('timeupdate',mark);
  document.getElementById('close-tutorial').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();button.focus();});
})();
