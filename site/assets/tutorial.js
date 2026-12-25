// Chapter buttons for the tutorial video. The video works without this script.
const video = document.getElementById('tutorial-video');
const chapters = document.querySelector('.chapters');
const buttons = [...chapters.querySelectorAll('button')];
const startOf = button => Number(button.dataset.start);
chapters.hidden = false;
for (const button of buttons) {
  button.addEventListener('click', () => {
    const seek = () => { video.currentTime = startOf(button); };
    if (video.readyState) seek();
    else video.addEventListener('loadedmetadata', seek, {once: true});
    video.play().catch(() => {});
  });
}
video.addEventListener('timeupdate', () => {
  const now = buttons.findLast(button => video.currentTime >= startOf(button) - 0.05);
  for (const button of buttons) { if (button === now) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current'); }
});
