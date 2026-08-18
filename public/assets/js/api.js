/* FeastRoyal — shared API helper
   Talks to our own backend (Express) at /api/* instead of localStorage. */

const API_BASE = (location.port === '5000') ? '/api' : 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('fr_token');
}

function authHeaders() {
  const t = getToken();
  return t ? { Authorization: 'Bearer ' + t } : {};
}

function isLoggedIn() {
  return !!getToken();
}

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem('fr_user') || 'null');
  } catch (e) {
    return null;
  }
}

async function apiFetch(path, opts = {}) {
  const res = await fetch(API_BASE + path, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(opts.headers || {}),
    },
  });

  let data = {};
  try { data = await res.json(); } catch (e) { /* empty body */ }

  if (!res.ok) {
    // Session expired / invalid token — clear it so the UI falls back to guest mode.
    if (res.status === 401) {
      localStorage.removeItem('fr_token');
      localStorage.removeItem('fr_user');
    }
    throw new Error(data.message || 'Something went wrong. Please try again.');
  }

  return data;
}
