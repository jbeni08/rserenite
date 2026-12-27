(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;

  var SUPABASE_URL = window.SUPABASE_URL;
  var SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY;

  var errorBox = document.getElementById('cf-error');
  var submitButton = document.getElementById('cf-submit');
  var successBox = document.getElementById('cf-success');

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
      message: getValue('cf-message')
    };

    var validationError = validate(fields);
    if (validationError) {
      showError(validationError);
      return;
    }

    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      showError("L'envoi n'est pas encore configuré. Écrivez-moi directement à contact@rserenite.fr.");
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
        submitButton.disabled = false;
        submitButton.innerHTML = originalLabel;
        showError("Une erreur est survenue lors de l'envoi. Réessayez ou écrivez-moi à contact@rserenite.fr.");
      });
  });
})();
