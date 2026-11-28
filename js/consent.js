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
    consent = { necessary: true, analytics: next.analytics === true, marketing: next.marketing === true };
    try { localStorage.setItem(KEY, JSON.stringify(consent)); } catch (e) {}
    window.dispatchEvent(new CustomEvent('ms:consent-change', { detail: Object.assign({}, consent) }));
    render();
  }

  window.MSConsent = {
    get: function () { return Object.assign({}, consent); },
    save: save,
    open: function () { render(true); }
  };

  function render(forceSettings) {
    var old = document.getElementById('ms-consent');
    if (old) old.remove();
    var launcher = document.getElementById('ms-consent-launch');
    if (!launcher) {
      launcher = document.createElement('button');
      launcher.id = 'ms-consent-launch';
      launcher.type = 'button';
      launcher.textContent = 'Preferências de cookies';
      launcher.addEventListener('click', function () { render(true); });
      document.body.appendChild(launcher);
    }
    var hasSavedChoice = false;
    try { hasSavedChoice = !!localStorage.getItem(KEY); } catch (e) {}
    launcher.hidden = !hasSavedChoice;
    if (hasSavedChoice && !forceSettings) return;

    var panel = document.createElement('section');
    panel.id = 'ms-consent';
    panel.setAttribute('aria-label', 'Preferências de privacidade');
    panel.setAttribute('role', 'dialog');
    panel.innerHTML =
      '<div class="ms-consent-card"><strong>Privacidade e cookies</strong>' +
      '<p>Usamos recursos necessários para o funcionamento do site. Com sua autorização, usamos Analytics para entender a navegação e Marketing para medir campanhas. Você pode alterar sua escolha quando quiser. <a href="/politicas.html#privacidade">Saiba mais</a>.</p>' +
      '<div class="ms-consent-actions"><button type="button" data-choice="reject">Rejeitar opcionais</button><button type="button" data-choice="settings">Configurar</button><button type="button" data-choice="accept">Aceitar selecionados</button></div>' +
      '<div class="ms-consent-settings" hidden><label><input type="checkbox" checked disabled> Necessários (sempre ativos)</label>' +
      '<label><input type="checkbox" id="ms-analytics" ' + (consent.analytics ? 'checked' : '') + '> Analytics</label>' +
      '<label><input type="checkbox" id="ms-marketing" ' + (consent.marketing ? 'checked' : '') + '> Marketing</label>' +
      '<button type="button" data-choice="save">Salvar preferências</button></div></div>';
    if (forceSettings) panel.querySelector('.ms-consent-settings').hidden = false;
    panel.addEventListener('click', function (event) {
      var button = event.target.closest('[data-choice]');
      if (!button) return;
      var choice = button.getAttribute('data-choice');
      if (choice === 'reject') save({ analytics: false, marketing: false });
      if (choice === 'settings') {
        var settings = panel.querySelector('.ms-consent-settings');
        settings.hidden = !settings.hidden;
      }
      if (choice === 'accept') {
        var box = panel.querySelector('.ms-consent-settings');
        save(box.hidden ? { analytics: true, marketing: true } : {
          analytics: panel.querySelector('#ms-analytics').checked,
          marketing: panel.querySelector('#ms-marketing').checked
        });
      }
      if (choice === 'save') save({
        analytics: panel.querySelector('#ms-analytics').checked,
        marketing: panel.querySelector('#ms-marketing').checked
      });
    });
    document.body.appendChild(panel);
    var launcher = document.getElementById('ms-consent-launch');
    if (!launcher) {
      launcher = document.createElement('button');
      launcher.id = 'ms-consent-launch';
      launcher.type = 'button';
      launcher.textContent = 'Preferências de cookies';
      launcher.addEventListener('click', function () { render(true); });
      document.body.appendChild(launcher);
    }

  }

  function init() { render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.dispatchEvent(new CustomEvent('ms:consent-change', { detail: Object.assign({}, consent) }));
})();