import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import './LoginModal.css';

export default function LoginModal({ role, onClose }) {
    const [mode, setMode] = useState('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const roleLabel = role === 'fundraiser' ? 'Catalyst / NGO' : 'Village Champion';
    const roleIcon = role === 'fundraiser' ? '🤝' : '🏡';
    const accentColor = '#2ecc71';

    const handleAuth = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (mode === 'signup') {
                const { data, error } = await supabase.auth.signUp({
                    email, password,
                    options: { data: { name, role } },
                });
                if (error) throw error;
                if (data.user) {
                    const { error: pe } = await supabase.from('profiles').insert({
                        id: data.user.id, email, name, role,
                    });
                    if (pe) throw pe;
                }
                toast.success('Account created! Please check your email to verify.');
                setMode('login');
            } else {
                const { data, error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;

                const { data: profile, error: profileError } = await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .single();

                if (profileError) throw profileError;

                const userRole = profile?.role ?? role;
                toast.success('Welcome back! Taking you to your dashboard.');
                onClose();
                navigate(userRole === 'fundraiser' ? '/fundraiser' : '/village');
            }
        } catch (err) {
            toast.error(err.message ?? 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            <motion.div
                className="modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
            >
                <motion.div
                    className="modal-box"
                    initial={{ opacity: 0, scale: 0.92, y: 30 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: 30 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <button className="modal-close" onClick={onClose}>✕</button>

                    <div className="modal-role-badge">
                        <span>{roleIcon}</span>
                        <span>{roleLabel}</span>
                    </div>

                    <h2 className="modal-title">
                        {mode === 'login' ? 'Welcome Back' : 'Join B2G'}
                    </h2>
                    <p className="modal-sub">
                        {mode === 'login'
                            ? `Sign in to your ${roleLabel} account`
                            : `Create your account as a ${roleLabel}`}
                    </p>

                    <form className="modal-form" onSubmit={handleAuth}>
                        {mode === 'signup' && (
                            <div className="form-group">
                                <label>Full Name</label>
                                <input
                                    type="text"
                                    placeholder="Your name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                />
                            </div>
                        )}
                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label>Password</label>
                            <input
                                type="password"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                            />
                        </div>
                        <button
                            type="submit"
                            className="modal-submit"
                            style={{ background: accentColor }}
                            disabled={loading}
                        >
                            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                        </button>
                    </form>

                    <p className="modal-switch">
                        {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                        <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>
                            {mode === 'login' ? 'Sign Up' : 'Sign In'}
                        </button>
                    </p>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
