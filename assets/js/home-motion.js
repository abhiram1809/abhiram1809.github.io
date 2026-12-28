(() => {
  if (!document.body.hasAttribute('data-home')) return;
  const timeline = document.querySelector('.timeline');
  const items = [...document.querySelectorAll('.timeline-item')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let scrollFrame = 0;

  const contactEmail = document.querySelector('#contact .contact-email');
  let contactFrame = 0;
  let contactJump;
  const cancelContactCue = () => {
    cancelAnimationFrame(contactFrame);
    contactFrame = 0;
    contactJump?.cancel();
  };
  document.querySelectorAll('a[href="#contact"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (!contactEmail || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      cancelContactCue();
      if (location.hash !== '#contact') history.pushState(null, '', '#contact');
      contactEmail.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'center' });
      const started = performance.now();
      let previousTop = null;
      let stableFrames = 0;
      const waitForArrival = () => {
        const rect = contactEmail.getBoundingClientRect();
        const visible = rect.top >= 0 && rect.bottom <= innerHeight;
        stableFrames = visible && previousTop !== null && Math.abs(rect.top - previousTop) < .5 ? stableFrames + 1 : 0;
        previousTop = rect.top;
        if (stableFrames >= 5) {
          contactFrame = 0;
          contactEmail.focus({ preventScroll: true });
          if (!reducedMotion.matches) contactJump = contactEmail.animate([
            { transform: 'translateY(0)', offset: 0 },
            { transform: 'translateY(-32px)', offset: .16, easing: 'ease-in' },
            { transform: 'translateY(0)', offset: .36, easing: 'ease-out' },
            { transform: 'translateY(-18px)', offset: .51, easing: 'ease-in' },
            { transform: 'translateY(0)', offset: .68, easing: 'ease-out' },
            { transform: 'translateY(-8px)', offset: .81, easing: 'ease-in' },
            { transform: 'translateY(0)', offset: 1 }
          ], { duration: 1100, easing: 'ease-out' });
        } else if (performance.now() - started < 5000) contactFrame = requestAnimationFrame(waitForArrival);
      };
      contactFrame = requestAnimationFrame(waitForArrival);
    });
  });
  window.addEventListener('wheel', cancelContactCue, { passive: true });
  window.addEventListener('touchmove', cancelContactCue, { passive: true });
  reducedMotion.addEventListener('change', cancelContactCue);

  const updateTimeline = () => {
    scrollFrame = 0;
    if (!timeline || !items.length) return;
    const rect = timeline.getBoundingClientRect();
    const focusLine = innerHeight * .64;
    const markerOffset = parseFloat(getComputedStyle(items[0], '::before').top) + 5.5;
    const length = items.at(-1).offsetTop - items[0].offsetTop;
    const progress = Math.max(0, Math.min(1, (focusLine - rect.top - markerOffset) / Math.max(1, length)));
    const active = items.filter((item) => item.getBoundingClientRect().top + markerOffset <= focusLine).at(-1);
    timeline.style.setProperty('--timeline-length', `${length}px`);
    timeline.style.setProperty('--timeline-progress', progress.toFixed(4));
    items.forEach((item) => item.classList.toggle('is-active', item === active));
  };
  const scheduleTimeline = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateTimeline);
  };
  window.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('resize', scheduleTimeline);
  window.addEventListener('pageshow', scheduleTimeline);
  document.addEventListener('portfolio:languagechange', scheduleTimeline);
  if (timeline && 'ResizeObserver' in window) new ResizeObserver(scheduleTimeline).observe(timeline);
  updateTimeline();
})();
