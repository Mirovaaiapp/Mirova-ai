import React, { createContext, useState, useEffect, useContext } from 'react';
import { AuthUser, HistoryItem } from './types';

// ====== AUTH CONTEXT ======

interface AuthContextType {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const storedUser = localStorage.getItem('mirova-user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('mirova-user', JSON.stringify(user));
    } else {
      localStorage.removeItem('mirova-user');
    }
  }, [user]);

  const login = (userData: AuthUser) => setUser(userData);
  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// ====== HISTORY CONTEXT ======

interface HistoryContextType {
    history: HistoryItem[];
    addHistoryItem: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
    clearHistory: () => void;
}

export const HistoryContext = createContext<HistoryContextType>({
    history: [],
    addHistoryItem: () => {},
    clearHistory: () => {},
});

export const HistoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [history, setHistory] = useState<HistoryItem[]>(() => {
        try {
            const storedHistory = localStorage.getItem('mirova-history');
            return storedHistory ? JSON.parse(storedHistory) : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem('mirova-history', JSON.stringify(history));
    }, [history]);

    const addHistoryItem = (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
        const newItem: HistoryItem = {
            ...item,
            id: Date.now().toString(),
            timestamp: new Date().toISOString(),
        };
        setHistory(prev => [newItem, ...prev]);
    };
    
    const clearHistory = () => {
        setHistory([]);
    };

    return (
        <HistoryContext.Provider value={{ history, addHistoryItem, clearHistory }}>
            {children}
        </HistoryContext.Provider>
    );
};