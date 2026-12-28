(() => {
  const panel = document.getElementById('vanish');
  if (!panel || panel.hidden) return;
  const { t } = window.DuckI18n;
  const message = panel.querySelector('[role=status]');
  const camera = panel.querySelector('select');
  const canvas = panel.querySelector('canvas');
  const options = document.getElementById('vanish-options');
  const engine = document.getElementById('vanish-engine');
  const dialog = panel.closest('dialog');
  const previewing = () => panel.open && dialog.open && !document.hidden;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    options.querySelector('[value=outline]').checked = false;
  }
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
  let busy, queued;
  let timer;
  let state, revision;
  function render(next, text) {
    state = next;
    panel.dataset.state = next;
    if (message.textContent !== text) message.textContent = text;
    camera.hidden = next !== 'idle' || !camera.options.length;
    options.hidden = next !== 'idle';
    engine.hidden = ['setup','idle','unknown'].includes(next);
    canvas.hidden = !previewing() || !['review','hidden','visible'].includes(next);
    canvas.setAttribute('aria-label', t(next === 'review' ? '空景預覽' : '輸出預覽'));
    if (canvas.hidden) canvas.getContext('2d').clearRect(0,0,320,180);
    for (const control of controls) {
      control.hidden = !actions[next].includes(control.dataset.vanish) ||
        (control.dataset.vanish === 'start' && camera.hidden);
    }
    quick.hidden = !['hidden','visible'].includes(next);
    quick.textContent = next === 'visible' ? t('立即隱身') : t('確認現身');
  }
  async function request(action) {
    const reading = action === 'status' || action === 'preview';
    if (busy) {
      if (busy === 'read' && !reading && !queued) queued = { action, revision };
      return;
    }
    if (action === 'show' && !confirm(t('這可能會讓你現身。確定切換？'))) return;
    busy = reading ? 'read' : 'write';
    clearTimeout(timer);
    if (!reading) {
      for (const button of [...controls, quick]) button.disabled = true;
      canvas.getContext('2d').clearRect(0,0,320,180);
    }
    if (action !== 'status' && action !== 'preview') message.textContent = t('處理中…');
    try {
      const input = { action };
      if (action === 'approve' || action === 'show') input.revision = revision;
      if (action === 'start') {
        input.index = Number(camera.value);
        input.features = [...options.querySelectorAll('input:checked')].map(node => node.value);
      }
      const response = await fetch('/api/vanish', {
        method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(input),
        signal:AbortSignal.timeout(action === 'install' ? 370000 : 20000),
      });
      if (response.status === 409) {
        if (!reading) render('unknown', t('操作未執行，請確認最新狀態'));
        timer = setTimeout(() => request('status'), 350);
        return;
      }
      if (!response.ok) throw new Error();
      const data = await response.json();
      revision = data.revision;
      if (data.cameras) {
        camera.replaceChildren(...Object.entries(data.cameras).map(([key,name]) => new Option(name,key)));
      }
      const vision = { loading:'AI 載入中', ready:'AI 就緒', failed:'AI 無法啟動，請使用按鈕' };
      engine.textContent = [data.gpu ? 'OpenCL GPU' : 'CPU', vision[data.vision] && t(vision[data.vision]),
        data.shortcuts != null && data.shortcuts !== 2 && t('快捷鍵衝突，請使用按鈕')].filter(Boolean).join(' · ');
      if (data.preview && previewing()) {
        const blob = new Blob([Uint8Array.from(atob(data.preview), c => c.charCodeAt(0))], {type:'image/jpeg'});
        const bitmap = await createImageBitmap(blob);
        canvas.getContext('2d').drawImage(bitmap,0,0);
        bitmap.close();
      }
      render(data.state, data.cameras && !camera.options.length ? t('找不到攝影機') :
        t(labels[data.state], { n:data.remaining }));
      if (data.state === 'countdown') timer = setTimeout(() => request('status'), 500);
      else if (['hidden','visible','covered'].includes(state)) {
        timer = setTimeout(() => request(previewing() ? 'preview' : 'status'), previewing() ? 150 : 700);
      }
    } catch {
      render('unknown', t(action === 'install' ? '安裝失敗，請確認 uv 與網路連線' : '無法連線，請檢查攝影機與 OBS Virtual Camera'));
    } finally {
      busy = false;
      if (!reading) for (const button of [...controls, quick]) button.disabled = false;
      if (queued) {
        const next = queued;
        queued = null;
        if (next.action === 'stop' || (next.action === 'hide' && state === 'visible') ||
            (state !== 'unknown' && next.revision === revision && actions[state].includes(next.action))) {
          void request(next.action);
        }
      }
    }
  }
  for (const control of controls) control.onclick = () => request(control.dataset.vanish);
  quick.onclick = () => request(state === 'visible' ? 'hide' : 'show');
  function refresh() {
    if (!previewing()) {
      canvas.hidden = true;
      canvas.getContext('2d').clearRect(0,0,320,180);
    } else {
      request('preview');
    }
  }
  panel.addEventListener('toggle', refresh);
  dialog.addEventListener('close', refresh);
  document.getElementById('open-settings').addEventListener('click', () => queueMicrotask(refresh));
  document.addEventListener('visibilitychange', refresh);
  request('status');
})();
