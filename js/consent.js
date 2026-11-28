/* Mama Sara — central de privacidade */
(function () {
  'use strict';
  var KEY = 'mamasara_consent_v1';
  var consent = read();

  function read() {
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      return saved && typeof saved === 'object'
        ? { necessary: true, analytics: saved.analytics === true, marketing: saved.marketing === true }
        : { necessary: true, analytics: false, marketing: false };
    } catch (e) {
      return { necessary: true, analytics: false, marketing: false };
    }
  }

  function save(next) {
    consent = {
      necessary: true,
      analytics: next.analytics === true,
      marketing: next.marketing === true
    };
    try { localStorage.setItem(KEY, JSON.stringify(consent)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('ms:consent-change', { detail: Object.assign({}, consent) }));
    render();
  }

  window.MSConsent = {
    get: function () { return Object.assign({}, consent); },
    save: save,
    open: function () { render(true); }
  };

  function ensureLauncher() {
    var launcher = document.getElementById('ms-consent-launch');
    if (launcher) return launcher;
    launcher = document.createElement('button');
    launcher.id = 'ms-consent-launch';
    launcher.type = 'button';
    launcher.textContent = 'Preferências de cookies';
    launcher.setAttribute('aria-label', 'Abrir preferências de privacidade');
    launcher.addEventListener('click', function () { render(true); });
    document.body.appendChild(launcher);
    return launcher;
  }

  function render(forceSettings) {
    var old = document.getElementById('ms-consent');
    if (old) old.remove();

    var launcher = ensureLauncher();
    var hasSavedChoice = false;
    try { hasSavedChoice = localStorage.getItem(KEY) !== null; } catch (e) {}
    launcher.hidden = !hasSavedChoice;
    if (hasSavedChoice && !forceSettings) return;

    var panel = document.createElement('section');
    panel.id = 'ms-consent';
    panel.setAttribute('aria-label', 'Preferências de privacidade');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.innerHTML =
      '<div class="ms-consent-backdrop" data-consent-backdrop></div>' +
      '<div class="ms-consent-card" role="document">' +
        '<div class="ms-consent-brand"><span class="ms-consent-mark" aria-hidden="true">✦</span><span>MAMA SARA <i>por Janaína Luz</i></span></div>' +
        '<p class="ms-consent-eyebrow">SUA PRIVACIDADE IMPORTA</p>' +
        '<h2>Uma escolha consciente</h2>' +
        '<p class="ms-consent-copy">Utilizamos cookies necessários para o funcionamento do site. Com sua permissão, também usamos recursos de análise e marketing para compreender visitas e campanhas. Você pode mudar sua escolha quando quiser.</p>' +
        '<a class="ms-consent-policy" href="/politicas.html#privacidade">Conheça nossa política de privacidade <span aria-hidden="true">↗</span></a>' +
        '<div class="ms-consent-options">' +
          '<div class="ms-consent-option"><span><b>Necessários</b><small>Essenciais para o site funcionar.</small></span><span class="ms-consent-always">Sempre ativos</span></div>' +
          '<label class="ms-consent-option" for="ms-analytics"><span><b>Analytics</b><small>Ajuda a entender como o site é utilizado.</small></span><input type="checkbox" id="ms-analytics" ' + (consent.analytics ? 'checked' : '') + '></label>' +
          '<label class="ms-consent-option" for="ms-marketing"><span><b>Marketing</b><small>Ajuda a medir campanhas e anúncios.</small></span><input type="checkbox" id="ms-marketing" ' + (consent.marketing ? 'checked' : '') + '></label>' +
        '</div>' +
        '<div class="ms-consent-actions">' +
          '<button type="button" class="ms-consent-reject" data-choice="reject">Recusar opcionais</button>' +
          '<button type="button" class="ms-consent-save" data-choice="save">Salvar escolhas</button>' +
          '<button type="button" class="ms-consent-accept" data-choice="accept">Aceitar todos</button>' +
        '</div>' +
        '<p class="ms-consent-footnote">Você mantém o controle das suas preferências.</p>' +
      '</div>';

    panel.addEventListener('click', function (event) {
      var button = event.target.closest('[data-choice]');
      if (button) {
        var choice = button.getAttribute('data-choice');
        if (choice === 'reject') save({ analytics: false, marketing: false });
        if (choice === 'save') save({
          analytics: panel.querySelector('#ms-analytics').checked,
          marketing: panel.querySelector('#ms-marketing').checked
        });
        if (choice === 'accept') save({ analytics: true, marketing: true });
      }
    });

    document.body.appendChild(panel);
    var firstButton = panel.querySelector('[data-choice="reject"]');
    if (firstButton) firstButton.focus();
  }

  function init() { render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.dispatchEvent(new CustomEvent('ms:consent-change', { detail: Object.assign({}, consent) }));
})();