(function () {
  'use strict';
  var form = document.getElementById('login-form');
  var msg = document.querySelector('.login__msg');
  fetch('/admin/status').then(function (r) { return r.json(); }).then(function (s) {
    if (!s.loginEnabled) {
      msg.textContent = 'Login is turned off until ADMIN_PASSWORD is set on the server.';
      form.querySelector('button').disabled = true;
    }
  }).catch(function () {});
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.textContent = '';
    var btn = form.querySelector('button');
    btn.disabled = true;
    fetch('/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: form.password.value })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (res.ok) { window.location.reload(); return; }
        msg.textContent = res.j.error || 'Could not sign in.';
        btn.disabled = false;
        form.password.select();
      })
      .catch(function () { msg.textContent = 'Network error. Try again.'; btn.disabled = false; });
  });
})();
