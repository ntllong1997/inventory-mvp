'use client';

import { createContext, useContext, useState, useEffect } from 'react';

type UserMode = 'employee' | 'manager' | null;

type AuthContextType = {
  mode: UserMode;
  username: string;
  login: (mode: UserMode, pin: string) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Simple PIN-based auth for MVP
const PINS = {
  employee: '4423',
  manager: '2797',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<UserMode>(null);
  const [username, setUsername] = useState('');

  useEffect(() => {
    const savedMode = localStorage.getItem('mode') as UserMode;
    const savedUsername = localStorage.getItem('username');
    if (savedMode && savedUsername) {
      setMode(savedMode);
      setUsername(savedUsername);
    }
  }, []);

  const login = (userMode: UserMode, pin: string): boolean => {
    if (!userMode) return false;
    
    if (PINS[userMode] === pin) {
      setMode(userMode);
      const name = userMode === 'employee' ? 'Employee' : 'Manager';
      setUsername(name);
      localStorage.setItem('mode', userMode);
      localStorage.setItem('username', name);
      return true;
    }
    return false;
  };

  const logout = () => {
    setMode(null);
    setUsername('');
    localStorage.removeItem('mode');
    localStorage.removeItem('username');
  };

  return (
    <AuthContext.Provider value={{ mode, username, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
