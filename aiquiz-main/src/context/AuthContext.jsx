import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ADMIN_ROLES = ['admin', 'super_admin'];

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    const rawUser = localStorage.getItem('user');
    const storedRole = localStorage.getItem('userRole');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      return { ...parsed, role: parsed.role || storedRole || 'user' };
    }
  } catch (err) {
    console.warn('Failed to parse stored user', err);
  }
  const fallbackRole = localStorage.getItem('userRole');
  const userId = localStorage.getItem('userId');
  if (userId) {
    return {
      user_id: userId,
      role: fallbackRole || 'user'
    };
  }
  return null;
};

const clearStoredSession = () => {
  localStorage.removeItem('user');
  localStorage.removeItem('userId');
  localStorage.removeItem('userRole');
  localStorage.removeItem('username');
  localStorage.removeItem('userAvatar');
  localStorage.removeItem('token');
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setUser(readStoredUser());
    setIsReady(true);
  }, []);

  const persistUser = useCallback((nextUser, token) => {
    if (!nextUser) {
      clearStoredSession();
      setUser(null);
      return;
    }

    const normalizedUser = {
      ...nextUser,
      role: nextUser.role || localStorage.getItem('userRole') || 'user'
    };
    const userId = normalizedUser.user_id || normalizedUser.id;

    localStorage.setItem('user', JSON.stringify(normalizedUser));
    if (userId) {
      localStorage.setItem('userId', String(userId));
    }
    localStorage.setItem('userRole', normalizedUser.role);
    if (normalizedUser.username) {
      localStorage.setItem('username', normalizedUser.username);
    }
    if (normalizedUser.avatar) {
      localStorage.setItem('userAvatar', normalizedUser.avatar);
    }
    if (token) {
      localStorage.setItem('token', token);
    }

    setUser(normalizedUser);
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setUser(null);
  }, []);

  const refresh = useCallback(() => {
    setUser(readStoredUser());
  }, []);

  const value = useMemo(() => {
    const role = user?.role || localStorage.getItem('userRole') || 'guest';
    const userId = user?.user_id || user?.id || localStorage.getItem('userId');
    return {
      user,
      userId,
      role,
      token: localStorage.getItem('token') || null,
      isReady,
      isAuthenticated: Boolean(userId),
      isAdmin: ADMIN_ROLES.includes(role),
      isSuperAdmin: role === 'super_admin',
      persistUser,
      logout,
      refresh
    };
  }, [user, persistUser, logout, refresh, isReady]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
