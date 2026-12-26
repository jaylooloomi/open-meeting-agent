(() => {
  const panel = document.getElementById('vanish');
  if (!panel || panel.hidden) return;
  const { t } = window.DuckI18n;
  const message = panel.querySelector('[role=status]');
  const camera = panel.querySelector('select');
  const canvas = panel.querySelector('canvas');
  const controls = panel.querySelectorAll('[data-vanish]');
  const quick = document.getElementById('vanish-quick');
  const labels = {
    setup:'請先安裝本機影像元件', idle:'請選擇實體攝影機', covered:'黑畫面，請拍攝空景',
    countdown:'請離開鏡頭，{n} 秒後拍攝', review:'請檢查空景，確認後才會送出',
    hidden:'隱身', visible:'現身', lost:'攝影機中斷，請停止後重新啟動',
  };
  const actions = {
    setup:['install'], idle:['list','start'], covered:['capture','stop'], countdown:['stop'],
    review:['capture','approve','stop'], hidden:['capture','show','stop'],
    visible:['hide','stop'], lost:['stop'], unknown:['status','stop'],
  };
  let busy = false;
  let timer;
  let state, revision;
  function render(next, text) {
    state = next;
    panel.dataset.state = next;
    message.textContent = text;
    camera.hidden = next !== 'idle' || !camera.options.length;
    canvas.hidden = next !== 'review';
    if (canvas.hidden) canvas.getContext('2d').clearRect(0,0,320,180);
    for (const control of controls) {
      control.hidden = !actions[next].includes(control.dataset.vanish) ||
        (control.dataset.vanish === 'start' && camera.hidden);
    }
    quick.hidden = !['hidden','visible'].includes(next);
    quick.textContent = next === 'visible' ? t('立即隱身') : t('確認現身');
  }
  async function request(action) {
    if (busy || (action === 'show' && !confirm(t('這可能會讓你現身。確定切換？')))) return;
    busy = true;
    clearTimeout(timer);
    for (const button of [...controls, quick]) button.disabled = true;
    if (action !== 'status') message.textContent = t('處理中…');
    try {
      const input = { action };
      if (action === 'approve' || action === 'show') input.revision = revision;
      if (action === 'start') input.index = Number(camera.value);
      const response = await fetch('/api/vanish', {
        method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(input),
        signal:AbortSignal.timeout(action === 'install' ? 370000 : 20000),
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      revision = data.revision;
      if (data.cameras) {
        camera.replaceChildren(...Object.entries(data.cameras).map(([key,name]) => new Option(name,key)));
      }
      if (data.state === 'review' && data.preview) {
        const blob = new Blob([Uint8Array.from(atob(data.preview), c => c.charCodeAt(0))], {type:'image/jpeg'});
        const bitmap = await createImageBitmap(blob);
        canvas.getContext('2d').drawImage(bitmap,0,0);
        bitmap.close();
      }
      render(data.state, data.cameras && !camera.options.length ? t('找不到攝影機') :
        t(labels[data.state], { n:data.remaining }));
      if (data.state === 'countdown') timer = setTimeout(() => request('status'), 500);
      else if (['hidden','visible','covered'].includes(state)) timer = setTimeout(() => request('status'), 3000);
    } catch {
      render('unknown', t(action === 'install' ? '安裝失敗，請確認 uv 與網路連線' : '無法連線，請檢查攝影機與 OBS Virtual Camera'));
    } finally {
      busy = false;
      for (const button of [...controls, quick]) button.disabled = false;
    }
  }
  for (const control of controls) control.onclick = () => request(control.dataset.vanish);
  quick.onclick = () => request(state === 'visible' ? 'hide' : 'show');
  panel.addEventListener('toggle', () => { if (panel.open) request('status'); });
  request('status');
})();
