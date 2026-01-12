import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const token = localStorage.getItem('token');

    if (loading && token) { // Simplistic loading check
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-zinc-950 text-violet-500">
                <Loader2 className="h-10 w-10 animate-spin" />
            </div>
        )
    }

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return children;
}
