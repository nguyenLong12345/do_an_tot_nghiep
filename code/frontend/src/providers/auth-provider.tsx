import React, { useState, useEffect, useCallback } from 'react';
import { AuthContext } from '../contexts/auth-context';
import { authService } from '../services/auth.service';
import type { User, LoginPayload } from '../types/auth';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem('user_info');
    if (cached) {
      try {
        return JSON.parse(cached) as User;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_info');
    setUser(null);
  }, []);

  const updateCurrentUser = useCallback((updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user_info', JSON.stringify(updatedUser));
  }, []);

  // Xác thực token khi tải lại ứng dụng
  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    authService
      .getMe()
      .then((res) => {
        if (res.data) {
          setUser(res.data);
          localStorage.setItem('user_info', JSON.stringify(res.data));
        }
      })
      .catch(() => {
        logout();
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [logout]);

  const login = async (payload: LoginPayload): Promise<User> => {
    const res = await authService.login(payload);
    const { accessToken, user: loggedInUser } = res.data;
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('user_info', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    return loggedInUser;
  };

  const role = user ? user.role : null;
  const isAuthenticated = Boolean(user && localStorage.getItem('access_token'));

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isLoading,
        login,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
