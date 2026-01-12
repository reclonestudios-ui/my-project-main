import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from 'axios';

interface User {
    id: string;
    name: string;
    email: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
    const [loading, setLoading] = useState(true);

    if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
        delete axios.defaults.headers.common['Authorization'];
    }

    useEffect(() => {
        // If we wanted to validate token on load, we would make an API call here.
        // For now we assume if token exists, we are logged in, but we might not have user details if we refreshed.
        // Ideally we fetch user profile here.
        const fetchUser = async () => {
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                // Need an endpoint to get current user?
                // "get user" isn't implemented in auth routes but often implied.
                // I'll skip fetching user details from API for now and just rely on local storage if we stored it,
                // or we just have the token.
                // Let's decode the token to get ID if needed, or just set loading false.
                setLoading(false);
            } catch (e) {
                localStorage.removeItem('token');
                setToken(null);
                setLoading(false);
            }
        }
        fetchUser();
    }, [token]);

    const login = async (email: string, password: string) => {
        try {
            const res = await axios.post('http://localhost:5000/api/auth/login', { email, password });
            const { token, user } = res.data;
            localStorage.setItem('token', token);
            setToken(token);
            setUser(user);
            return { success: true };
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Login failed' };
        }
    };

    const register = async (name: string, email: string, password: string) => {
        try {
            await axios.post('http://localhost:5000/api/auth/register', { name, email, password });
            return { success: true };
        } catch (err: any) {
            return { success: false, error: err.response?.data?.message || 'Registration failed' };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within AuthProvider");
    return context;
};
