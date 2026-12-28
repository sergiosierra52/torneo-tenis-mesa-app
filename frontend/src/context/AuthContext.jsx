import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, setUnauthorizedHandler } from '../lib/api.js';

/* Sesión: usuario actual y su rol (administrador | usuario). */
const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const normalizar = (u) => u && ({ ...u, rol: typeof u.rol === 'object' ? u.rol?.nombre : u.rol });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cargando, setCargando] = useState(!!getToken());
  const [aviso, setAviso] = useState('');

  const logout = useCallback((mensaje) => {
    setToken(null); setUser(null);
    setAviso(typeof mensaje === 'string' ? mensaje : '');
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => logout('Tu sesión terminó. Inicia sesión de nuevo.'));
    if (!getToken()) return;
    api.get('/auth/me').then((r) => setUser(normalizar(r.user))).catch(() => setToken(null)).finally(() => setCargando(false));
  }, [logout]);

  const login = async (username, password) => {
    const r = await api.post('/auth/login', { username, password });
    setToken(r.token); setAviso('');
    setUser(normalizar(r.user));
  };

  const registrar = async (datos) => {
    const r = await api.post('/auth/register', datos);
    setAviso('');
    return r.message;   // la cuenta queda pendiente de aprobación
  };

  const refrescarPerfil = async () => { const r = await api.get('/auth/me'); setUser(normalizar(r.user)); };

  return (
    <Ctx.Provider value={{ user, cargando, aviso, login, registrar, logout, refrescarPerfil, isAdmin: user?.rol === 'administrador' }}>
      {children}
    </Ctx.Provider>
  );
}
