/* GA4 e Meta Pixel: carregados somente após consentimento explícito. */
(function () {
  'use strict';
  var GA4_ID = 'G-K12JZ0CMZP';
  var META_PIXEL_ID = '928346779861349';
  var gaLoaded = false;
  var pixelLoaded = false;

  function addScript(src) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    document.head.appendChild(script);
  }

  function updateGoogleConsent(granted) {
    if (!window.gtag) return;
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
  }

  function loadAnalytics() {
    if (gaLoaded) {
      updateGoogleConsent(true);
      return;
    }
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    });
    updateGoogleConsent(true);
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
    addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID));
  }

  function loadMarketing() {
    if (pixelLoaded) {
      if (window.fbq) window.fbq('consent', 'grant');
      return;
    }
    pixelLoaded = true;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('consent', 'grant');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }

  function applyConsent(consent) {
    consent = consent || {};
    if (consent.analytics) loadAnalytics();
    else updateGoogleConsent(false);

    if (consent.marketing) loadMarketing();
    else if (window.fbq) window.fbq('consent', 'revoke');
  }

  window.addEventListener('ms:consent-change', function (event) {
    applyConsent(event.detail);
  });
  if (window.MSConsent) applyConsent(window.MSConsent.get());
})();
