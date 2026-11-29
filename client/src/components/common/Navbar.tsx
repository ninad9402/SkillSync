import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NotificationBell } from '../features/NotificationBell';

const Navbar: React.FC = () => {
    const { user, logout } = useAuth();
    const [scrolled, setScrolled] = React.useState(false);

    React.useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav className={`fixed w-full z-50 top-0 start-0 transition-all duration-300 ${scrolled ? 'bg-black/60 backdrop-blur-xl border-b border-white/10' : 'bg-transparent border-transparent'
            }`}>
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                <Link to="/" className="flex items-center space-x-2 group">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-amber-600 flex items-center justify-center text-black font-bold text-lg shadow-lg shadow-primary/20 group-hover:shadow-primary/40 transition-shadow">
                        S
                    </div>
                    <span className="self-center text-lg font-bold tracking-tight text-white group-hover:text-primary transition-colors">
                        Skill Sync
                    </span>
                </Link>

                <div className="flex items-center space-x-3 md:space-x-6">
                    {user ? (
                        <>
                            {/* Credits Display */}
                            <div className="hidden md:flex items-center gap-2 bg-zinc-800/50 px-3 py-1.5 rounded-full border border-zinc-700/50">
                                <span className="text-yellow-500">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 18V6" /></svg>
                                </span>
                                <span className="text-sm font-semibold text-zinc-100">{user.credits} Credits</span>
                                <Link
                                    to="/buy-credits"
                                    className="ml-2 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg hover:shadow-orange-500/20 transition-all hover:scale-105"
                                >
                                    + Buy
                                </Link>
                            </div>

                            <div className="flex items-center gap-4">
                                <Link to="/lectures" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors relative group">
                                    Browse
                                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full" />
                                </Link>
                                <Link to="/upload-lecture" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors relative group">
                                    Upload
                                    <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-full" />
                                </Link>
                                {user.role === 'admin' && (
                                    <Link to="/admin" className="text-sm font-medium text-amber-500 hover:text-amber-400 transition-colors relative group">
                                        Admin
                                        <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-amber-500 transition-all duration-300 group-hover:w-full" />
                                    </Link>
                                )}
                            </div>

                            <div className="h-6 w-[1px] bg-white/10 mx-2" />

                            {/* Notification Bell (Microservice Port 5001) */}
                            <NotificationBell />

                            <Link to={`/profile/${user._id}`} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
                                <span className="text-sm font-medium text-zinc-300 hidden md:block">
                                    {user.name}
                                </span>
                                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-zinc-800 to-zinc-900 border border-white/10 flex items-center justify-center text-zinc-300 font-bold text-xs ring-2 ring-transparent group-hover:ring-primary/50 transition-all overflow-hidden">
                                    {user.profilePhoto ? (
                                        <img 
                                            src={user.profilePhoto.startsWith('http') ? user.profilePhoto : `${import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace('/api', '') : 'http://localhost:5001'}${user.profilePhoto.startsWith('/') ? '' : '/'}${user.profilePhoto}`} 
                                            alt={user.name} 
                                            className="w-full h-full object-cover" 
                                        />
                                    ) : (
                                        user.name.charAt(0)
                                    )}
                                </div>
                            </Link>

                            <button
                                onClick={logout}
                                className="text-sm font-medium text-zinc-500 hover:text-white transition-colors"
                            >
                                Sign out
                            </button>
                        </>
                    ) : (
                        <div className="flex items-center gap-4">
                            <Link to="/login" className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">
                                Log in
                            </Link>
                            <Link
                                to="/register"
                                className="h-9 px-5 rounded-full bg-primary text-black font-semibold text-sm hover:bg-primary/90 transition-colors flex items-center justify-center shadow-lg shadow-primary/20"
                            >
                                Get Started
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
