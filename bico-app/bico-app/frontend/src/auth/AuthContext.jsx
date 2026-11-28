import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/endpoints.js';
import { getToken, setOnUnauthorized, setToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(Boolean(getToken()));

  const logout = useCallback(() => {
    setToken(null);
    setUsuario(null);
  }, []);

  // Al abrir la app: si hay token guardado, pedimos /me para saber quién eres (y si el token sigue siendo válido).
  useEffect(() => {
    setOnUnauthorized(logout);
    if (!getToken()) return;
    api.me().then(setUsuario).catch(logout).finally(() => setCargando(false));
  }, [logout]);

  const login = useCallback(async (correo, password) => {
    const { token, usuario: u } = await api.login({ correo, password });
    setToken(token);
    setUsuario(u);
    return u;
  }, []);

  const value = useMemo(() => ({ usuario, cargando, login, logout }), [usuario, cargando, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** A dónde mandar a cada rol después de iniciar sesión. */
export const inicioPorRol = (rol) => ({ CLIENTE: '/reservar', EMPLEADO: '/mostrador', ADMINISTRADOR: '/admin' })[rol] ?? '/';
