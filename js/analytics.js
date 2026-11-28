/* GA4 e Meta Pixel: carregados somente após consentimento explícito. */
(function () {
  'use strict';

  var GA4_ID = 'G-K12JZ0CMZP';
  var META_PIXEL_ID = '928346779861349';

  // Estados separados: fila/configuração preparada não significa script remoto carregado.
  var gaConfigured = false;
  var gaScriptState = 'idle'; // idle | loading | loaded | failed
  var pixelInitialized = false;
  var pixelScriptState = 'idle'; // idle | loading | loaded | failed

  function loadRemoteScript(src, onLoad, onError) {
    var script = document.createElement('script');
    script.async = true;
    script.src = src;
    script.onload = function () {
      if (onLoad) onLoad();
    };
    script.onerror = function () {
      if (onError) onError();
      script.remove();
    };
    document.head.appendChild(script);
    return script;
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
    window.dataLayer = window.dataLayer || [];
    if (!window.gtag) {
      window.gtag = function () { window.dataLayer.push(arguments); };
    }

    if (!gaConfigured) {
      window.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
      // Conceder antes do config evita que o page_view automático seja
      // processado enquanto analytics_storage ainda está negado.
      window.gtag('consent', 'update', {
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
      window.gtag('js', new Date());
      window.gtag('config', GA4_ID);
      gaConfigured = true;
    } else {
      updateGoogleConsent(true);
    }

    if (gaScriptState === 'loading' || gaScriptState === 'loaded') return;
    gaScriptState = 'loading';

    loadRemoteScript(
      'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID),
      function () { gaScriptState = 'loaded'; },
      function () { gaScriptState = 'failed'; }
    );
  }

  function ensurePixelQueue() {
    if (window.fbq) return;
    !function (f, b, e, v, n, t, s) {
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = false;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      t.onload = function () { pixelScriptState = 'loaded'; n.loaded = true; };
      t.onerror = function () { pixelScriptState = 'failed'; t.remove(); };
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
      pixelScriptState = 'loading';
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  }

  function loadMarketing() {
    ensurePixelQueue();

    // A concessão deve preceder init/track para que o PageView já nasça autorizado.
    window.fbq('consent', 'grant');

    if (!pixelInitialized) {
      window.fbq('init', META_PIXEL_ID);
      window.fbq('track', 'PageView');
      pixelInitialized = true;
    }

    // O snippet padrão inicia o download na primeira criação da fila.
    // Se falhar, permite nova tentativa sem repetir init ou PageView.
    if (pixelScriptState === 'failed') {
      pixelScriptState = 'loading';
      loadRemoteScript(
        'https://connect.facebook.net/en_US/fbevents.js',
        function () { pixelScriptState = 'loaded'; if (window.fbq) window.fbq.loaded = true; },
        function () { pixelScriptState = 'failed'; }
      );
    }
  }

  function applyConsent(consent) {
    consent = consent || {};

    if (consent.analytics === true) loadAnalytics();
    else updateGoogleConsent(false);

    if (consent.marketing === true) loadMarketing();
    else if (window.fbq) window.fbq('consent', 'revoke');
  }

  window.addEventListener('ms:consent-change', function (event) {
    applyConsent(event.detail);
  });

  if (window.MSConsent) applyConsent(window.MSConsent.get());
})();
