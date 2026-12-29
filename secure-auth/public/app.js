const $ = (id) => document.getElementById(id);
const show = (text) => { $('msg').textContent = text; };

async function api(url, body) {
  const res = await fetch(url, body === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({ message: 'Something went wrong' }));
  return { ok: res.ok, data };
}

// Connects a form to a backend API
function handle(id, url, after) {
  const form = $(id);
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    show('Please wait...');
    const { ok, data } = await api(url, body);
    show(data.message);
    if (after) after(ok, data, body);
  });
}

// Shows the next form with the email already filled in
function nextStep(formId, email) {
  const form = $(formId);
  form.hidden = false;
  form.elements.email.value = email;
}

handle('login', '/api/auth/login', (ok, data, body) => {
  if (ok) location.href = 'dashboard.html';
  if (data.needsOtp) location.href = 'register.html#' + encodeURIComponent(body.email);
});
handle('register', '/api/auth/register', (ok, data, body) => { if (ok) nextStep('verify', body.email); });
handle('verify', '/api/auth/verify-otp');
handle('forgot', '/api/auth/forgot-password', (ok, data, body) => { if (ok) nextStep('reset', body.email); });
handle('reset', '/api/auth/reset-password');

// Arriving from login with an unverified account
if ($('verify') && location.hash) nextStep('verify', decodeURIComponent(location.hash.slice(1)));

// Dashboard
if ($('welcome')) {
  (async () => {
    const { ok, data } = await api('/api/user/me');
    if (!ok) { location.href = 'index.html'; return; }
    // textContent (not innerHTML) prevents XSS
    $('welcome').textContent = `Welcome ${data.name} (${data.email}). Role: ${data.role}`;
    if (data.role !== 'admin') return;
    $('admin').hidden = false;
    const users = await api('/api/user/all');
    for (const u of users.data) {
      const li = document.createElement('li');
      li.textContent = `${u.name} - ${u.email} - ${u.role}`;
      $('users').appendChild(li);
    }
  })();

  $('logout').addEventListener('click', async () => {
    await api('/api/auth/logout', {});
    location.href = 'index.html';
  });
}
