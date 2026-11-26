/* =========================================================
   CLIENTE DE LA API (backend Express + Supabase)
   El token JWT se guarda en localStorage. Si el servidor responde 401
   (sesión vencida o usuario desactivado) se cierra la sesión.
   ========================================================= */
const BASE = (import.meta.env && import.meta.env.VITE_API_URL) || '/api';
const KEY = 'tt_token';

let token = null;
try { token = localStorage.getItem(KEY); } catch { /* sin almacenamiento */ }
let onUnauthorized = null;

export const setToken = (t) => { token = t; try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* ignorar */ } };
export const getToken = () => token;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  if (!res.ok) {
    const esLogin = path.startsWith('/auth/login') || path.startsWith('/auth/forgot') || path.startsWith('/auth/security-question');
    if (res.status === 401 && token && !esLogin && onUnauthorized) onUnauthorized();
    throw new ApiError(res.status, (data && data.error) || `Error ${res.status}`);
  }
  return data;
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b ?? {}),
  patch: (p, b) => request('PATCH', p, b ?? {}),
  del: (p) => request('DELETE', p)
};

/* Conversión entre los nombres de la base (español) y los de la app */
export const catDesdeApi = (c) => ({ id: c.id, name: c.nombre, order: c.orden });
export const jugadorDesdeApi = (j) => ({ id: j.id, name: j.nombre, categoryId: j.categoria_id || null, createdAt: j.created_at });
