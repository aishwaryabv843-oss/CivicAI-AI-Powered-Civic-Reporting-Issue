import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as authApi from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('civicai_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('civicai_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getMe()
      .then(({ user }) => {
        setUser(user);
        localStorage.setItem('civicai_user', JSON.stringify(user));
      })
      .catch(() => {
        localStorage.removeItem('civicai_token');
        localStorage.removeItem('civicai_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await authApi.login({ email, password });
    localStorage.setItem('civicai_token', token);
    localStorage.setItem('civicai_user', JSON.stringify(user));
    setUser(user);
    return user;
  }, []);

  const register = useCallback(async (payload) => {
    const { token, user } = await authApi.register(payload);
    localStorage.setItem('civicai_token', token);
    localStorage.setItem('civicai_user', JSON.stringify(user));
    setUser(user);
    return user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('civicai_token');
    localStorage.removeItem('civicai_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
