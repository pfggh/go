/*
 * ChatGPT page: the one WhatsApp button (#bar) slides up after a scroll, an opened question or 8 seconds, then stays.
 * lp.js makes its link and reports ClickButton. Sent from here, combined pixel only: ViewContent (prices on screen for
 * 2 seconds) and the custom event Engaged (when the button appears, with the reason).
 */
(function () {
  'use strict';
  var bar = document.getElementById('bar');
  if (!bar) return;
  function track(name, data) {
    // combined pixel only: the GPT pixel takes sales only (owner, 2026-12-01)
    try { if (window.ttq) window.ttq.instance('DBV30EBC77UCDH70T290').track(name, data); } catch (e) { /* tracking must never break the page */ }
  }
  var shown = false;
  function show(reason) {
    if (shown) return;
    shown = true;
    bar.classList.add('on');
    track('Engaged', { content_id: 'ai', description: reason });
  }
  addEventListener('scroll', function () { if (window.scrollY > 120) show('scroll'); }, { passive: true });
  var questions = document.querySelectorAll('details');
  for (var i = 0; i < questions.length; i++) {
    questions[i].addEventListener('toggle', function () {
      if (!this.open) return;
      show('question');
      // keep the answer above the button
      var over = this.getBoundingClientRect().bottom + bar.offsetHeight + 12 - innerHeight;
      if (over > 0) scrollBy({ top: over, behavior: 'smooth' });
    });
  }
  setTimeout(function () { show('time'); }, 8000);

  // some in-app browsers do not hand over to WhatsApp: after a tap, show the number to message by hand
  var note = document.getElementById('note');
  bar.querySelector('a').addEventListener('click', function () {
    setTimeout(function () { if (note) note.textContent = 'WhatsApp didn\u2019t open? Message +961 76 970 994'; }, 1500);
  });

  var prices = document.getElementById('prices');
  if (prices && 'IntersectionObserver' in window) {
    var timer;
    var seen = new IntersectionObserver(function (e) {
      clearTimeout(timer);
      if (!e[0].isIntersecting) return;
      timer = setTimeout(function () {
        seen.disconnect();
        track('ViewContent', { content_type: 'product', content_id: 'ai' });
      }, 2000);
    }, { threshold: 0.5 });
    seen.observe(prices);
  }
})();
