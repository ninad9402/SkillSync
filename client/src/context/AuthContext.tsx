import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { supabase } from '../lib/supabaseClient';
import type { User, LoginResponse } from '../types';

interface AuthContextType {
    user: User | null; // Note: LoginResponse might not have full user details, keep simple for now
    token: string | null;
    loading: boolean;
    login: (data: LoginResponse) => void;
    logout: () => void;
    register: (data: LoginResponse) => void;
    updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const checkAuth = async () => {
            if (token) {
                try {
                    const { data } = await api.get('/auth/profile');
                    setUser(data);
                } catch (error) {
                    console.error('Auth check failed', error);
                    logout();
                }
            }
            setLoading(false);
        };
        checkAuth();
    }, [token]);

    const login = (data: LoginResponse | any) => {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        // Profile is fetched in useEffect
        // For immediate UI update set full available user details
        setUser({
            _id: data._id,
            name: data.name,
            email: data.email,
            profilePhoto: data.profilePhoto,
            authProvider: data.authProvider,
            credits: data.credits ?? 50,
            role: data.role ?? 'user',
        } as User);
    };

    const register = (data: LoginResponse) => {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser({ _id: data._id, name: data.name, email: data.email } as User);
    };

    const logout = async () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
        try {
            await supabase.auth.signOut();
        } catch (err) {
            console.error('Supabase signOut error:', err);
        }
    };

    const updateUser = (userData: User) => {
        setUser(userData);
    }

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, register, updateUser }}>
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
