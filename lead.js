/*
 * ChatGPT page: the one WhatsApp button (#bar) slides up after a scroll, an opened question or 4 seconds, then stays.
 * The 4 seconds are a CSS animation in lead.css, so the button appears even if this file never loads; the link itself
 * is plain HTML with the message in it. This file adds: the earlier appearance on a scroll or an opened question,
 * keeping the button inside the visible part of the screen, the number to message by hand after a tap, and, for the
 * combined pixel only, ViewContent (prices on screen for 2 seconds) and the custom event Engaged (when the button
 * appears, with the reason). lp.js adds the ref code to the link and reports ClickButton.
 */
(function () {
  'use strict';
  var WAIT = 4000; // same as the animation delay in lead.css
  var bar = document.getElementById('bar');
  if (!bar) return;
  function track(name, data) {
    // combined pixel only: the GPT pixel takes sales only (owner, 2026-12-01)
    try { if (window.ttq) window.ttq.instance('DBV30EBC77UCDH70T290').track(name, data); } catch (e) { /* tracking must never break the page */ }
  }
  // each part runs on its own: a failure in one must not stop the others
  function safely(part) { try { part(); } catch (e) { /* the button still appears after 4 seconds */ } }

  var shown = false;
  function show(reason) {
    if (shown) return;
    shown = true;
    bar.className += ' on';
    track('Engaged', { content_id: 'ai', description: reason });
  }

  safely(function onScroll() {
    function check() {
      var y = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
      if (y > 120) show('scroll');
    }
    window.addEventListener('scroll', check, false);
    document.addEventListener('touchmove', check, false); // some in-app browsers send scroll late
  });

  safely(function onQuestion() {
    var questions = document.querySelectorAll('details');
    function opened(q) {
      if (!q.open) { q.wasOpen = false; return; }
      if (q.wasOpen) return; // already handled
      q.wasOpen = true;
      show('question');
      // keep the answer above the button
      var over = q.getBoundingClientRect().bottom + bar.offsetHeight + 12 - window.innerHeight;
      if (over > 0) window.scrollBy(0, over);
    }
    for (var i = 0; i < questions.length; i++) {
      (function (q) {
        q.addEventListener('toggle', function () { opened(q); });
        // browsers without the toggle event
        q.addEventListener('click', function () { setTimeout(function () { opened(q); }, 0); });
      })(questions[i]);
    }
  });

  safely(function onTime() { setTimeout(function () { show('time'); }, WAIT); });

  // Keep the button inside the part of the screen that is really visible (keyboards, in-app browser bars)
  safely(function stayVisible() {
    var vv = window.visualViewport;
    if (!vv) return;
    function fit() {
      var gap = 0;
      if (Math.abs(vv.scale - 1) < 0.01) gap = Math.round(window.innerHeight - vv.height - vv.offsetTop);
      bar.style.bottom = gap > 0 ? gap + 'px' : '';
    }
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', fit);
    fit();
  });

  // some in-app browsers do not hand over to WhatsApp: after a tap, show the number to message by hand
  safely(function fallbackNumber() {
    var note = document.getElementById('note');
    var link = bar.querySelector('a');
    if (!note || !link) return;
    link.addEventListener('click', function () {
      setTimeout(function () { note.textContent = 'WhatsApp didn’t open? Message +961 76 970 994'; }, 1500);
    });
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
