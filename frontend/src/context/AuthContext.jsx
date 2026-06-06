/* eslint-disable react-refresh/only-export-components */
/**
 * Auth context - user state, login, signup, logout
 */
import { createContext, useContext, useState, useEffect } from 'react';
import { authApi, registerUnauthorizedHandler } from '../lib/api';

const AuthContext = createContext(null);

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
    try {
      await authApi.logout();
    } catch {
      // Ignore logout errors so local auth state still resets.
    }
    setUser(null);
  };

  const value = { user, loading, login, signup, logout, refetchUser: loadUser };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
