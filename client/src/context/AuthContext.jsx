import React, { createContext, useContext, useState } from 'react';
import { authService } from '../features/auth/authService';
import { STORAGE_KEYS } from '../constants/storage.constant';
import { ROLES } from '../constants/roles.constant';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.USER);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN) || '');
  const [loading, setLoading] = useState(false);

  const login = async (username, password) => {
    setLoading(true);
    try {
      const res = await authService.login(username, password);
      if (res.success && res.data) {
        const { user: userData, token: userToken } = res.data;
        setUser(userData);
        setToken(userToken);
        localStorage.setItem(STORAGE_KEYS.TOKEN, userToken);
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
        return { success: true, message: res.message, user: userData };
      }
      return { success: false, message: res.message || 'Đăng nhập không thành công.' };
    } catch (err) {
      return { success: false, message: err.message || 'Lỗi kết nối máy chủ.' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const res = await authService.register(userData);
      return res;
    } catch (err) {
      return { success: false, message: err.message || 'Lỗi khi đăng ký tài khoản.' };
    } finally {
      setLoading(false);
    }
  };

  const updateUser = (partialUser) => {
    setUser((prev) => {
      const next = { ...(prev || {}), ...partialUser };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        updateUser,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === ROLES.ADMIN,
        isProvider: user?.role === ROLES.PROVIDER,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
