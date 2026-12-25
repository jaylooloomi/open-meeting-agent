const button = document.querySelector('[data-copy]');
const promptText = document.getElementById('prompt');
const feedback = document.querySelector('.start [role=status]');
const zh = document.documentElement.lang.startsWith('zh');
const label = button.querySelector('span');
const initial = label.textContent;
const guide = promptText.querySelector('a');
const text = promptText.textContent.replace(guide.textContent, guide.textContent + ' (' + guide.href + ')');
let reset;
button.hidden = false;
button.addEventListener('click', async () => {
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = zh ? '已複製，貼給你的 Agent' : 'Copied. Paste into your agent';
    feedback.textContent = label.textContent;
    reset = setTimeout(() => { label.textContent = initial; feedback.textContent = ''; }, 3200);
  } catch {
    let field = document.querySelector('.manual');
    if (!field) {
      field = document.createElement('textarea');
      field.className = 'manual';
      field.readOnly = true;
      field.setAttribute('aria-label', initial);
      button.after(field);
    }
    field.value = text;
    field.focus();
    field.select();
    label.textContent = zh ? '請手動複製下方文字' : 'Copy the selected text below';
    feedback.textContent = label.textContent;
  }
});
