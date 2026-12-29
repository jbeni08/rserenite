     (function () {
  var form = document.getElementById('contact-form');
  if (!form) return;

  // Présélection du besoin selon la page d'origine (/contact?besoin=repondre)
  var need = document.getElementById('cf-need');
  var wanted = new URLSearchParams(window.location.search).get('besoin');
  if (need && wanted && need.querySelector('option[value="' + encodeURIComponent(wanted) + '"]')) {
    need.value = wanted;
  }

  var SUPABASE_URL = window.SUPABASE_URL;
  var SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY;

  var errorBox = document.getElementById('cf-error');
  var submitButton = document.getElementById('cf-submit');
  var successBox = document.getElementById('cf-success');

  // Vérification anti-robot Cloudflare Turnstile (active si la clé de site est renseignée)
  var siteKey = window.TURNSTILE_SITE_KEY;
  var widgetId = null;
  var token = '';
  if (siteKey) {
    window.onTurnstileLoad = function () {
      widgetId = window.turnstile.render('#cf-turnstile', {
        sitekey: siteKey,
        language: 'fr',
        callback: function (t) { token = t; },
        'expired-callback': function () { token = ''; }
      });
    };
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
    script.async = true;
    document.head.appendChild(script);
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function clearError() {
    errorBox.textContent = '';
    errorBox.hidden = true;
  }

  function validate(fields) {
    if (!fields.name || !fields.email || !fields.message) {
      return 'Merci de remplir tous les champs obligatoires (*).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) {
      return 'Merci de saisir une adresse e-mail valide.';
    }
    return null;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();

    var getValue = function (id) {
      return document.getElementById(id).value.trim();
    };

    var fields = {
      name: getValue('cf-name'),
      email: getValue('cf-email'),
      company: getValue('cf-company'),
      phone: getValue('cf-phone'),
      message: getValue('cf-message'),
      website: getValue('cf-website')
    };

    var validationError = validate(fields);
    if (validationError) {
      showError(validationError);
      return;
    }

    if (siteKey && !token) {
      showError('Merci de patienter pendant la vérification anti-robot, puis réessayez.');
      return;
    }
    fields.token = token;
    // Le besoin choisi est ajouté en tête du message (aucun changement côté serveur)
    if (need) fields.message = 'Besoin : ' + need.options[need.selectedIndex].text + '\n\n' + fields.message;

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      showError("L'envoi n'est pas encore configuré. Utilisez le bouton « Préférer un e-mail ? » ci-dessous.");
      return;
    }

    var endpoint = SUPABASE_URL + '/functions/v1/contact-notification';

    submitButton.disabled = true;
    var originalLabel = submitButton.innerHTML;
    submitButton.textContent = 'Envoi en cours…';

    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY
      },
      body: JSON.stringify(fields)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || data.ok !== true) throw new Error('bad payload');
        form.hidden = true;
        successBox.hidden = false;
        successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      })
      .catch(function () {
        // un jeton Turnstile ne sert qu'une fois
        if (widgetId !== null) { token = ''; window.turnstile.reset(widgetId); }
        submitButton.disabled = false;
        submitButton.innerHTML = originalLabel;
        showError("Une erreur est survenue lors de l'envoi. Réessayez ou utilisez le bouton « Préférer un e-mail ? » ci-dessous.");
      });
  });
})();
