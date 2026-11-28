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
    if (localStorage.getItem(KEY) && !forceSettings) return;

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
    var style = document.createElement('style');
    style.textContent =
      '#ms-consent{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;font:14px/1.5 system-ui,-apple-system,sans-serif;color:#29231f}' +
      '#ms-consent .ms-consent-card{max-width:760px;margin:auto;padding:18px 20px;background:#fff;border:1px solid #e8ddd5;border-radius:14px;box-shadow:0 8px 36px #24170f2b}' +
      '#ms-consent strong{display:block;font-size:16px;margin-bottom:5px}#ms-consent p{margin:0 0 12px;color:#554b45}#ms-consent a{color:#8a452b}' +
      '#ms-consent .ms-consent-actions,#ms-consent .ms-consent-settings{display:flex;flex-wrap:wrap;gap:8px;align-items:center}' +
      '#ms-consent .ms-consent-settings{margin-top:14px;padding-top:12px;border-top:1px solid #eee}' +
      '#ms-consent button{border:1px solid #a34f2b;border-radius:7px;padding:9px 13px;background:#fff;color:#71381f;font:inherit;cursor:pointer}' +
      '#ms-consent button[data-choice="accept"],#ms-consent [data-choice="save"]{background:#a34f2b;color:#fff}' +
      '#ms-consent-launch{position:fixed;z-index:9998;left:12px;bottom:12px;border:1px solid #a34f2b;border-radius:20px;padding:7px 11px;background:#fff;color:#71381f;font:12px system-ui;cursor:pointer}' +
      '@media(max-width:560px){#ms-consent{left:8px;right:8px;bottom:8px}#ms-consent .ms-consent-card{padding:14px}#ms-consent .ms-consent-actions button{flex:1}#ms-consent .ms-consent-settings{align-items:flex-start;flex-direction:column}}';
    panel.appendChild(style);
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
    launcher.hidden = !localStorage.getItem(KEY);
  }

  function init() { render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  window.dispatchEvent(new CustomEvent('ms:consent-change', { detail: Object.assign({}, consent) }));
})();