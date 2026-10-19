import { createContext } from 'react';
import type { User, UserRole, LoginPayload } from '../types/auth';

export interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  logout: () => void;
  updateCurrentUser: (user: User) => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
