/*
 * ChatGPT page. The WhatsApp buttons are plain links in the page (under the hero and at the end), so they work even
 * if no script runs. This file only adds:
 *   - the pinned bottom button (#bar), shown while neither button in the page is on screen (one button at a time);
 *   - after a tap, the number to message by hand, for in-app browsers that do not hand over to WhatsApp;
 *   - combined pixel only: ViewContent (prices on screen for 2 seconds) and the custom event Engaged (first scroll,
 *     opened question or 8 seconds on the page).
 * lp.js adds the ref code to the links and reports ClickButton.
 */
(function () {
  'use strict';
  function track(name, data) {
    // combined pixel only: the GPT pixel takes sales only (owner, 2026-12-01)
    try { if (window.ttq) window.ttq.instance('DBV30EBC77UCDH70T290').track(name, data); } catch (e) { /* tracking must never break the page */ }
  }
  // each part runs on its own: a failure in one must not stop the others
  function safely(part) { try { part(); } catch (e) { /* the plain links still work */ } }

  var bar = document.getElementById('bar');

  safely(function pinnedButton() {
    var top = document.getElementById('top');
    var end = document.getElementById('end');
    if (!bar || !top) return;
    if ('IntersectionObserver' in window) {
      var onScreen = { top: true, end: false };
      var watch = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) onScreen[entries[i].target.id] = entries[i].isIntersecting;
        bar.classList.toggle('on', !onScreen.top && !onScreen.end);
      });
      watch.observe(top);
      if (end) watch.observe(end);
    } else {
      // old browsers: show it once the first button has scrolled away, hide it again near the end
      var check = function () {
        var past = top.getBoundingClientRect().bottom < 0;
        var atEnd = end && end.getBoundingClientRect().top < innerHeight;
        bar.classList.toggle('on', past && !atEnd);
      };
      addEventListener('scroll', check, { passive: true });
      check();
    }
  });

  safely(function engaged() {
    var sent = false;
    function engage(reason) {
      if (sent) return;
      sent = true;
      track('Engaged', { content_id: 'ai', description: reason });
    }
    addEventListener('scroll', function () { if (window.scrollY > 120) engage('scroll'); }, { passive: true });
    var questions = document.querySelectorAll('details');
    for (var i = 0; i < questions.length; i++) {
      questions[i].addEventListener('toggle', function () {
        if (!this.open) return;
        engage('question');
        // keep the answer above the pinned button
        if (!bar || !bar.classList.contains('on')) return;
        var over = this.getBoundingClientRect().bottom + bar.offsetHeight + 12 - innerHeight;
        if (over > 0) scrollBy(0, over);
      });
    }
    setTimeout(function () { engage('time'); }, 8000);
  });

  safely(function fallbackNumber() {
    var links = document.querySelectorAll('a[data-wa]');
    var notes = document.querySelectorAll('.note');
    function tapped() {
      setTimeout(function () {
        for (var n = 0; n < notes.length; n++) notes[n].textContent = 'WhatsApp didn’t open? Message +961 76 970 994';
      }, 1500);
    }
    for (var i = 0; i < links.length; i++) links[i].addEventListener('click', tapped);
  });

  safely(function pricesSeen() {
    var prices = document.getElementById('prices');
    if (!prices || !('IntersectionObserver' in window)) return;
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
  });
})();
