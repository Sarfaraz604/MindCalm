import { useState, useEffect } from 'react';
import { authApi, registerUnauthorizedHandler } from '../lib/api';
import { AuthContext } from './auth';

const isAuthScreen = () => ['/login', '/signup'].includes(window.location.pathname);

const redirectToLogin = () => {
  if (!isAuthScreen()) {
    window.location.assign('/login');
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = async () => {
    try {
      const { data } = await authApi.me();
      setUser(data.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unregister = registerUnauthorizedHandler(() => {
      setUser(null);
      setLoading(false);
      redirectToLogin();
    });

    loadUser();

    return unregister;
  }, []);

  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    setUser(data.data.user);
    return data;
  };

  const signup = async (email, password, name) => {
    const { data } = await authApi.signup({ email, password, name });
    setUser(data.data.user);
    return data;
  };

  const logout = async () => {
    await authApi.logout().catch(() => undefined);
    setUser(null);
  };

  const value = { user, loading, login, signup, logout, refetchUser: loadUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
