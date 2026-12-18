(function () {
  'use strict';

  const cover = document.getElementById('wedding-cover');
  const open = document.getElementById('open-invitation-btn');
  const reveal = document.getElementById('invitation-reveal');
  const video = document.getElementById('invitation-video');
  const controls = document.getElementById('invitation-controls');
  const skip = document.getElementById('invitation-skip');
  const sound = document.getElementById('invitation-sound');
  const cornerFlowers = cover.querySelectorAll('#top-corner-flower, #corner-flower');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const guestName = document.getElementById('name-box-input');
  const params = new URLSearchParams(window.location.search);
  const name = (params.get('name') || params.get('to') || '').trim();
  if (name) guestName.textContent = name;

  function fitGuestName() {
    if (cover.hidden) return;

    let size = window.innerWidth <= 480 ? 12.8 : 13;
    guestName.style.fontSize = size + 'px';
    while (guestName.scrollWidth > guestName.clientWidth && size > 10) {
      size = Math.max(10, size - 0.5);
      guestName.style.fontSize = size + 'px';
    }
  }

  fitGuestName();
  document.fonts?.ready.then(fitGuestName);
  window.addEventListener('resize', fitGuestName);

  let playbackAttempt = 0;
  let waitingTimer;

  function showBackground() {
    playbackAttempt += 1;
    window.clearTimeout(waitingTimer);
    video.pause();
    reveal.dataset.state = 'revealed';
    controls.hidden = true;
    if (!reducedMotion.matches) reveal.dispatchEvent(new Event('invitation-revealed'));
    reveal.focus({ preventScroll: true });
  }

  function waitForPlayback() {
    window.clearTimeout(waitingTimer);
    if (!controls.hidden) waitingTimer = window.setTimeout(showBackground, 4500);
  }

  function updateSoundLabel() {
    sound.textContent = video.muted ? 'បើកសំឡេង' : 'បិទសំឡេង';
  }

  async function playIntro() {
    const attempt = ++playbackAttempt;
    controls.hidden = false;
    reveal.dataset.state = 'loading';
    skip.focus({ preventScroll: true });

    if (video.error) video.load();
    video.currentTime = 0;
    waitForPlayback();

    try {
      await video.play();
    } catch {
      if (attempt !== playbackAttempt) return;

      if (video.muted || video.error) {
        showBackground();
        return;
      }

      video.muted = true;
      try {
        await video.play();
      } catch {
        if (attempt === playbackAttempt) showBackground();
      }
    }
  }

  open.addEventListener('click', () => {
    reveal.prepend(...cornerFlowers);
    reveal.hidden = false;
    cover.hidden = true;
    if (reducedMotion.matches) {
      showBackground();
    } else {
      playIntro();
    }
  }, { once: true });

  skip.addEventListener('click', showBackground);
  reveal.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !controls.hidden) showBackground();
  });
  sound.addEventListener('click', () => {
    video.muted = !video.muted;
  });

  video.addEventListener('volumechange', updateSoundLabel);
  video.addEventListener('waiting', waitForPlayback);
  video.addEventListener('playing', () => {
    if (controls.hidden) return;

    window.clearTimeout(waitingTimer);
    reveal.dataset.state = 'playing';
  });
  video.addEventListener('ended', () => {
    if (!controls.hidden) showBackground();
  });
  video.addEventListener('error', () => {
    if (!controls.hidden) showBackground();
  });
})();
