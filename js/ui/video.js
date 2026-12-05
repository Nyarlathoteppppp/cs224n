/* Offline Manim player. Native controls play the whole film; step buttons play one worked step. */
(function (C) {
  'use strict';

  const h = C.dom.h;
  function clock(seconds) {
    const t = Math.floor(seconds);
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }

  function mount(id, lesson, initialStep = 0) {
    const movie = h('video.lesson-film', {
      controls: true, playsinline: true, preload: 'metadata',
      poster: lesson.poster, src: lesson.src, 'aria-label': lesson.title
    });
    const note = h('div.lesson-film-note');
    let active = -1;
    let selectedEnd = null;
    let pending = null;
    let initialSeek = initialStep;
    const steps = lesson.steps;

    function show(index) {
      if (index === active) return;
      active = index;
      buttons.forEach((button, n) => {
        if (index === n) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      note.innerHTML = C.md.render(steps[index].detail);
    }

    function sync() {
      if (selectedEnd !== null && !movie.seeking && movie.currentTime >= selectedEnd) {
        const stop = selectedEnd;
        selectedEnd = null;
        movie.pause();
        movie.currentTime = Math.max(0, stop - 1 / 15);
        return;
      }
      const index = steps.reduce((last, step, n) => step.start <= movie.currentTime ? n : last, 0);
      show(index);
    }

    function playStep(index) {
      show(index);
      if (movie.readyState < 1) {
        pending = index;
        movie.load();
        return;
      }
      pending = null;
      selectedEnd = steps[index + 1]?.start ?? null;
      movie.currentTime = steps[index].start;
      movie.play().catch(() => { selectedEnd = null; });
    }

    const buttons = steps.map((step, index) => h('button.lesson-film-step', {
      type: 'button', onclick: () => playStep(index),
      'aria-label': step.label + ' · ' + clock(step.start)
    }, h('span.lesson-film-time', clock(step.start)), h('span', step.label)));
    show(initialStep);
    movie.addEventListener('loadedmetadata', () => {
      if (pending !== null) playStep(pending);
      else if (initialSeek > 0) movie.currentTime = steps[initialSeek].start;
      initialSeek = 0;
    });
    movie.addEventListener('timeupdate', sync);
    // A native scrub or play gesture returns control to the full-length video.
    ['pointerdown', 'keydown'].forEach(event => movie.addEventListener(event, () => { selectedEnd = null; }));
    movie.addEventListener('ended', () => { selectedEnd = null; });
    return h('figure.lesson-film-card', { 'data-lesson-video': id },
      h('figcaption.lesson-film-title', lesson.title),
      movie, h('div.lesson-film-steps', buttons), note);
  }

  C.player = { mount };
})(window.CS224N);
