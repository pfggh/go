/* Teshrij page script: gives each visitor a short reference code, adds it to the WhatsApp message and reports page views and taps. */
(function () {
  'use strict';

  var ENDPOINT = 'https://kfgswynickhywzhneltu.supabase.co/functions/v1/lp_click';
  var WHATSAPP = '96176970994';
  var META_PIXEL = '1629320494505137';
  var LETTER = { services: 'S' };
  var ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0, 1, I, O
  var KEEP_DAYS = 7; // a returning visitor keeps their code this long, unless they arrive from a new ad click
  var KEPT_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id', 'fbclid', 'ad_id', 'adset_id', 'campaign_id', 'gad_source', 'gad_campaignid'];

  var product = document.body.getAttribute('data-product');
  var letter = LETTER[product];
  if (!letter) return;
  // short content id for pixel reports
  var PIXEL_ID = 'services';

  var query;
  try { query = new URLSearchParams(location.search); } catch (e) { query = { get: function () { return null; } }; } // very old webview: no ad click id, the page still works
  var storeKey = 'teshrij_ref_' + product;

  function load() {
    try { return JSON.parse(localStorage.getItem(storeKey)) || null; } catch (e) { return null; }
  }
  function save(v) {
    try { localStorage.setItem(storeKey, JSON.stringify(v)); } catch (e) { /* private mode: the code lives for this page view */ }
  }
  function newCode() {
    var out = letter;
    try {
      var bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      for (var i = 0; i < bytes.length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
    } catch (e) { // no crypto in this webview: a plain random code still links the chat to the click
      out = letter;
      for (var k = 0; k < 6; k++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    }
    return out;
  }
  function cookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }

  // The visitor's code: reuse the stored one, except when it is old or this is a different ad click
  var urlClick = query.get('ttclid');
  var urlFb = query.get('fbclid'); // Meta's click id, case sensitive: kept exactly as it arrived
  // Google's click id: gclid, or gbraid / wbraid (iPhones); case sensitive, kept exactly as they arrived
  var urlG = query.get('gclid'), urlGb = query.get('gbraid'), urlWb = query.get('wbraid');
  var urlGoogle = urlG || urlGb || urlWb;
  var saved = load();
  var fresh = saved && saved.code && Date.now() - saved.t < KEEP_DAYS * 864e5;
  if (!fresh || (urlClick && urlClick !== saved.ttclid) || (urlFb && urlFb !== saved.fbclid) ||
      (urlGoogle && urlGoogle !== (saved.gclid || saved.gbraid || saved.wbraid))) {
    saved = {
      code: newCode(), ttclid: urlClick || null, t: Date.now(),
      fbclid: urlFb || null, fbc: urlFb ? 'fb.1.' + Date.now() + '.' + urlFb : null, // Meta's click id format
      gclid: urlG || null, gbraid: urlGb || null, wbraid: urlWb || null
    };
    save(saved);
  }
  var code = saved.code;

  // Meta pixel: the page's <head> loads it; it starts here so it can carry the ref code as the visitor id
  function fb() {
    // Meta browser pixel OFF since 2026-11-23 (owner); the loader in the page head is commented out too.
    // try { if (window.fbq) window.fbq.apply(null, arguments); } catch (err) { /* ignore */ }
  }
  fb('init', META_PIXEL, { external_id: code });
  fb('track', 'PageView');

  var params = {};
  KEPT_PARAMS.forEach(function (k) { if (query.get(k)) params[k] = query.get(k); });

  function report(event, extra) {
    var body = JSON.stringify({
      code: code,
      event: event,
      value: extra && extra.value,
      plan: extra && extra.plan,
      ttclid: saved.ttclid,
      ttp: cookie('_ttp'), // set by the TikTok pixel
      fbc: saved.fbc || cookie('_fbc'),
      fbp: cookie('_fbp'), // set by the Meta pixel
      gclid: saved.gclid || undefined,
      gbraid: saved.gbraid || undefined,
      wbraid: saved.wbraid || undefined,
      url: location.href.slice(0, 1000),
      referrer: document.referrer.slice(0, 1000),
      params: params
    });
    try {
      // a string body is sent as text/plain: no CORS preflight, and it survives leaving the page
      if (navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, body)) return;
      fetch(ENDPOINT, { method: 'POST', body: body, keepalive: true });
    } catch (e) { /* tracking must never break the page */ }
  }

  function waLink(message) {
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message + '\n\nRef: ' + code);
  }
  function track(name, data, id) {
    try {
      if (!window.ttq) return;
      var px = window.ttq;
      px.track(name, data, { event_id: id });
    } catch (err) { /* ignore */ }
  }
  // Any tap that opens WhatsApp. Same event id as the backend's ClickButton, so TikTok counts it once.
  function tapped() {
    report('click');
    track('ClickButton', { content_type: 'product', content_id: PIXEL_ID + '_whatsapp_button' }, 'click_' + code);
    fb('track', 'Contact', { content_name: PIXEL_ID + ' WhatsApp button' }, { eventID: 'click_' + code });
  }

  // the services page changes its button's message after load: it builds the link (with the ref code) here
  window.teshrijWa = waLink;

  // ---- the small "Message us" escape: <a data-wa="message"> ----
  var asks = document.querySelectorAll('a[data-wa]');
  for (var i = 0; i < asks.length; i++) {
    asks[i].href = waLink(asks[i].getAttribute('data-wa'));
    asks[i].addEventListener('click', tapped);
  }


  // The bottom bar repeats the Continue button; show it only while the plan card's button is out of view
  var bar = document.getElementById('bar');
  var go = document.getElementById('go');
  if (bar && go && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      bar.classList.toggle('hide', entries[0].isIntersecting);
    }).observe(go);
  }

  // Every WhatsApp link carries the ref code, whichever code created the link
  function stamp(a) {
    var url;
    try { url = new URL(a.href); } catch (e) { return; }
    if (url.hostname !== 'wa.me') return;
    var text = url.searchParams.get('text') || '';
    if (text.indexOf('Ref: ' + code) < 0) a.href = waLink(text || 'Hello!');
  }
  var waLinks = document.querySelectorAll('a[href*="wa.me"]');
  for (var w = 0; w < waLinks.length; w++) stamp(waLinks[w]);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me"]');
    if (a) stamp(a);
  }, true); // runs before the browser follows the link

  report('view');
})();
