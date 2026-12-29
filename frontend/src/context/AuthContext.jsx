import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);
const TOKEN_KEY = 'careerhub_token';
const ROLE_KEY = 'careerhub_role';
const USER_KEY = 'careerhub_user';

function clearStoredSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(ROLE_KEY);
  window.localStorage.removeItem(USER_KEY);
}

function storeSession(session) {
  window.localStorage.setItem(TOKEN_KEY, session.token);
  window.localStorage.setItem(ROLE_KEY, session.role);
  window.localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  return session;
}

export function dashboardPath(role) {
  return role ? `/${role}/dashboard` : '/login';
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const acceptSession = useCallback((data, tokenOverride) => {
    const next = storeSession({
      token: tokenOverride || data.token,
      role: data.role,
      user: data.user,
    });
    setSession(next);
    return next;
  }, []);

  const clearSession = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const updateCurrentUser = useCallback((user) => {
    if (!session) return;
    acceptSession({ role: session.role, user }, session.token);
  }, [acceptSession, session]);

  const updateProfileImage = useCallback((imageUrl) => {
    if (!['seeker', 'company'].includes(session?.role) || window.localStorage.getItem(TOKEN_KEY) !== session.token) return;
    updateCurrentUser({
      ...session.user,
      image_url: imageUrl,
      ...(session.role === 'company' ? { logo_url: imageUrl } : {}),
    });
  }, [session, updateCurrentUser]);

  useEffect(() => {
    const handleExpired = () => {
      clearStoredSession();
      setSession(null);
    };
    const handleUnverified = () => {
      setSession((current) => {
        if (!current) return current;
        const next = { ...current, user: { ...current.user, email_verified: false } };
        window.localStorage.setItem(USER_KEY, JSON.stringify(next.user));
        return next;
      });
    };
    window.addEventListener('careerhub:auth-expired', handleExpired);
    window.addEventListener('careerhub:email-unverified', handleUnverified);

    const token = window.localStorage.getItem(TOKEN_KEY);
    if (!token || window.location.pathname === '/auth/callback') {
      setIsLoading(false);
      return () => {
        window.removeEventListener('careerhub:auth-expired', handleExpired);
        window.removeEventListener('careerhub:email-unverified', handleUnverified);
      };
    }

    api.get('/me')
      .then(({ data }) => acceptSession(data.data, token))
      .catch(() => clearSession())
      .finally(() => setIsLoading(false));

    return () => {
      window.removeEventListener('careerhub:auth-expired', handleExpired);
      window.removeEventListener('careerhub:email-unverified', handleUnverified);
    };
  }, [acceptSession, clearSession]);

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/login', credentials);
    return acceptSession(data.data);
  }, [acceptSession]);

  const register = useCallback(async (values) => {
    const { data } = await api.post('/register', values);
    return acceptSession(data.data);
  }, [acceptSession]);

  const completeOAuth = useCallback(async (code) => {
    const { data } = await api.post('/auth/google/exchange', { code });
    return acceptSession(data.data);
  }, [acceptSession]);

  const logout = useCallback(async () => {
    try {
      await api.post('/logout');
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const value = useMemo(() => ({
    session,
    role: session?.role || null,
    user: session?.user || null,
    isLoading,
    login,
    register,
    logout,
    completeOAuth,
    updateCurrentUser,
    updateProfileImage,
  }), [session, isLoading, login, register, logout, completeOAuth, updateCurrentUser, updateProfileImage]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
