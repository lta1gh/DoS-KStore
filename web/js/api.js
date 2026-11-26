const API_URL = 'http://localhost:5000/api';

const getToken = () => localStorage.getItem('token');
const isLoggedIn = () => !!getToken();
const isAdmin = () => localStorage.getItem('isAdmin') === 'true';
const getUsername = () => localStorage.getItem('username') || '';

function setAuth(data) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('username', data.username);
  localStorage.setItem('isAdmin', data.isAdmin);
}
function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  localStorage.removeItem('isAdmin');
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (getToken()) headers['Authorization'] = 'Bearer ' + getToken();
  const res = await fetch(API_URL + path, { ...options, headers });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    if (res.status === 401) { clearAuth(); }
    throw new Error((data && data.error) || `Ошибка ${res.status}`);
  }
  return data;
}

function money(v) {
  return Number(v).toLocaleString('ru-RU') + ' ₽';
}