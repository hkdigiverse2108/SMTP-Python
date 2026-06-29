import { create } from 'zustand';

export type UserRole = 'super_admin' | 'school_admin' | 'student';

export interface User {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  role: UserRole;
  schoolId?: string;
  standard?: string;
  division?: string;
  rollNo?: string;
  otr?: string;
  dob?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  initialize: () => void;
}

const getInitialAuth = () => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');
  if (token && userStr) {
    try {
      return { token, user: JSON.parse(userStr) as User };
    } catch (e) {
      localStorage.clear();
    }
  }
  return { token: null, user: null };
};

const initialAuth = getInitialAuth();

export const useAuthStore = create<AuthState>((set) => ({
  user: initialAuth.user,
  token: initialAuth.token,
  login: (user, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    set({ user, token });
  },
  logout: () => {
    localStorage.clear();
    set({ user: null, token: null });
  },
  initialize: () => {
    // Keep as no-op or re-verify if needed
  },
}));
