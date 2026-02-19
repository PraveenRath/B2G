import { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import ChatModal from '../components/ChatModal';
import './VillageDashboard.css';

const CATEGORIES = [
    'Water & Sanitation',
    'Education',
    'Healthcare',
    'Roads & Infrastructure',
    'Agriculture',
    'Electricity',
    'Other',
];

const CATEGORY_ICONS = {
    'Water & Sanitation': '💧',
    'Education': '📚',
    'Healthcare': '🏥',
    'Roads & Infrastructure': '🛣️',
    'Agriculture': '🌾',
    'Electricity': '⚡',
    'Other': '🧩',
};

const STATUS_LABELS = {
    pending: { label: 'Under Review', color: '#fbbf24' },
    verified: { label: 'Verified & Live', color: '#60a5fa' },
    funded: { label: 'Fully Funded', color: '#2ecc71' },
};

const EMPTY_FORM = {
    village_name: '',
    location: '',
    category: '',
    title: '',
    description: '',
    amount_needed: '',
};

export default function VillageDashboard() {
    const { profile, signOut } = useAuth();
    const navigate = useNavigate();

    const [myNeeds, setMyNeeds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [submissionMode, setSubmissionMode] = useState(null); // 'direct' or 'derived'
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [activeChat, setActiveChat] = useState(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    // AI Tool States
    const [aiInput, setAiInput] = useState('');
    const [aiAnalyzing, setAiAnalyzing] = useState(false);
    const [aiSuggestions, setAiSuggestions] = useState([]);

    useEffect(() => {
        if (profile?.id) fetchMyNeeds();
    }, [profile]);

    const fetchMyNeeds = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('village_needs')
                .select('*')
                .eq('submitted_by', profile.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setMyNeeds(data ?? []);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load your submissions.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleRunAI = async () => {
        if (!aiInput.trim()) return;
        setAiAnalyzing(true);
        setAiSuggestions([]);

        try {
            const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
            const { data } = await axios.post(`${apiBase}/ai/analyze-needs`, {
                description: aiInput
            });

            if (data.suggestions) {
                setAiSuggestions(data.suggestions);
                toast.success('AI Analysis Complete! See suggestions below.');
            } else {
                throw new Error('No suggestions received');
            }
        } catch (err) {
            console.error('AI Error:', err);
            toast.error(err.response?.data?.error || 'AI analysis failed. Please try again.');
        } finally {
            setAiAnalyzing(false);
        }
    };

    const selectSuggestion = (s) => {
        setForm({
            ...EMPTY_FORM,
            title: s.title,
            description: s.desc,
            amount_needed: s.amount,
            category: s.cat
        });
        setSubmissionMode('direct');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.category) { toast.error('Please select a category.'); return; }
        setSubmitting(true);
        try {
            const { error } = await supabase.from('village_needs').insert({
                submitted_by: profile.id,
                village_name: form.village_name,
                location: form.location,
                category: form.category,
                title: form.title,
                description: form.description,
                amount_needed: Number(form.amount_needed),
                amount_raised: 0,
                status: 'pending'
            });
            if (error) throw error;
            toast.success('Need submitted! Our team will verify it shortly 🙏');
            closeForm();
            fetchMyNeeds();
        } catch (err) {
            toast.error(err.message ?? 'Submission failed.');
        } finally {
            setSubmitting(false);
        }
    };

    const closeForm = () => {
        setShowForm(false);
        setSubmissionMode(null);
        setForm(EMPTY_FORM);
        setAiInput('');
        setAiSuggestions([]);
    };

    const progressPercent = (need) =>
        Math.min(100, Math.round(((need.amount_raised ?? 0) / need.amount_needed) * 100));

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    return (
        <div className="vd-root">
            <div className="vd-orb vd-orb-1" />
            <div className="vd-orb vd-orb-2" />

            {/* Navbar */}
            <nav className="vd-nav">
                <div className="vd-nav-brand">
                    <span className="vd-nav-logo">B2G</span>
                    <span className="vd-nav-tag">Village Portal</span>
                </div>
                <div className="vd-nav-right">
                    <span className="vd-nav-user">🏡 {profile?.name ?? 'Champion'}</span>
                    <button className="vd-signout" onClick={() => setShowLogoutConfirm(true)}>Sign Out</button>
                </div>
            </nav>

            <main className="vd-main">
                {/* Welcome */}
                <motion.div
                    className="vd-welcome"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                >
                    <div className="vd-welcome-text">
                        <h1 className="vd-title">Your Village, <span className="vd-accent">Your Voice</span></h1>
                        <p className="vd-sub">
                            Submit your community's needs and connect with fundraisers who can make it real.
                        </p>
                    </div>
                    <button className="vd-new-btn" onClick={() => setShowForm(true)}>
                        + Submit a Need
                    </button>
                </motion.div>

                {/* Stats bar */}
                <motion.div
                    className="vd-stats"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    <div className="vd-stat">
                        <span className="vd-stat-num">{myNeeds.length}</span>
                        <span className="vd-stat-label">Total Submitted</span>
                    </div>
                    <div className="vd-stat-div" />
                    <div className="vd-stat">
                        <span className="vd-stat-num">{myNeeds.filter(n => n.status === 'verified').length}</span>
                        <span className="vd-stat-label">Verified & Live</span>
                    </div>
                    <div className="vd-stat-div" />
                    <div className="vd-stat">
                        <span className="vd-stat-num">{myNeeds.filter(n => n.status === 'funded').length}</span>
                        <span className="vd-stat-label">Fully Funded</span>
                    </div>
                    <div className="vd-stat-div" />
                    <div className="vd-stat">
                        <span className="vd-stat-num">
                            ₹{myNeeds.reduce((s, n) => s + (n.amount_raised ?? 0), 0).toLocaleString('en-IN')}
                        </span>
                        <span className="vd-stat-label">Total Raised</span>
                    </div>
                </motion.div>

                {/* My Needs */}
                <div className="vd-section-label">My Submissions</div>

                {loading ? (
                    <div className="vd-loading">
                        <div className="vd-spinner" />
                        <p>Loading your submissions...</p>
                    </div>
                ) : myNeeds.length === 0 ? (
                    <motion.div
                        className="vd-empty"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                    >
                        <span>🌱</span>
                        <p>You haven't submitted any needs yet.</p>
                        <button className="vd-empty-btn" onClick={() => setShowForm(true)}>
                            Submit Your First Need
                        </button>
                    </motion.div>
                ) : (
                    <div className="vd-grid">
                        {myNeeds.map((need, i) => {
                            const st = STATUS_LABELS[need.status] ?? STATUS_LABELS.pending;
                            return (
                                <motion.div
                                    key={need.id}
                                    className="vd-card"
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.07 }}
                                >
                                    <div className="vd-card-top">
                                        <span className="vd-cat-badge">
                                            {CATEGORY_ICONS[need.category]} {need.category}
                                        </span>
                                        <span className="vd-status-dot" style={{ background: st.color }}>
                                            {st.label}
                                        </span>
                                    </div>
                                    <h3 className="vd-card-title">{need.title}</h3>
                                    <p className="vd-card-location">📍 {need.village_name} · {need.location}</p>
                                    <p className="vd-card-desc">{need.description}</p>

                                    <div className="vd-progress-wrap">
                                        <div className="vd-progress-bar">
                                            <div
                                                className="vd-progress-fill"
                                                style={{ width: `${progressPercent(need)}%` }}
                                            />
                                        </div>
                                        <div className="vd-progress-labels">
                                            <span className="vd-raised">₹{(need.amount_raised ?? 0).toLocaleString('en-IN')} raised</span>
                                            <span className="vd-goal">₹{need.amount_needed.toLocaleString('en-IN')} needed</span>
                                        </div>
                                    </div>

                                    <div className="vd-card-footer">
                                        <div className="vd-card-meta">
                                            <span>{progressPercent(need)}% funded</span>
                                            <span>{new Date(need.created_at).toLocaleDateString('en-IN')}</span>
                                        </div>
                                        <button
                                            className="vd-chat-btn"
                                            onClick={() => setActiveChat(need)}
                                        >
                                            💬 Messages
                                        </button>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* Submit Flow Modals */}
            <AnimatePresence>
                {showForm && (
                    <motion.div
                        className="vd-modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeForm}
                    >
                        {/* Choice Overlay */}
                        {!submissionMode && (
                            <motion.div
                                className="vd-selection-modal"
                                initial={{ opacity: 0, scale: 0.9, y: 40 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.9, y: 40 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button className="vd-modal-close" onClick={closeForm}>✕</button>
                                <h2 className="vd-selection-title">How would you like to <span className="vd-accent">Champion</span>?</h2>
                                <p className="vd-selection-sub">Choose a method to submit your village's needs.</p>

                                <div className="vd-selection-grid">
                                    <div className="vd-selection-card" onClick={() => setSubmissionMode('direct')}>
                                        <div className="vd-sel-icon">📝</div>
                                        <h3>Direct Submission</h3>
                                        <p>You already know exactly what's needed. Fill out the form manually.</p>
                                        <button className="vd-sel-btn">Enter Direct →</button>
                                    </div>

                                    <div className="vd-selection-card vd-featured-card" onClick={() => setSubmissionMode('derived')}>
                                        <div className="vd-sel-badge">RECOMMENDED</div>
                                        <div className="vd-sel-icon">✨</div>
                                        <h3>Impact Assistant</h3>
                                        <p>Describe your village's situation or resource. Our AI will suggest professional projects and funding goals.</p>
                                        <button className="vd-sel-btn">Open Impact Assistant →</button>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* AI Tool (Derived) */}
                        {submissionMode === 'derived' && (
                            <motion.div
                                className="vd-form-modal vd-ai-modal"
                                initial={{ opacity: 0, x: 50 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -50 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button className="vd-modal-close" onClick={closeForm}>✕</button>
                                <button className="vd-back-btn" onClick={() => setSubmissionMode(null)}>← Back to choice</button>

                                <h2 className="vd-form-title">Impact <span className="vd-accent">Assistant</span></h2>
                                <p className="vd-form-sub">Describe your village's situation or resource (e.g., "We have a lake with fish but yield is low").</p>

                                <div className="vd-ai-input-wrap">
                                    <textarea
                                        className="vd-ai-textarea"
                                        placeholder="Tell us about the challenge or resource..."
                                        value={aiInput}
                                        onChange={(e) => setAiInput(e.target.value)}
                                        rows={4}
                                    />
                                    <button
                                        className="vd-ai-run-btn"
                                        onClick={handleRunAI}
                                        disabled={aiAnalyzing || !aiInput.trim()}
                                    >
                                        {aiAnalyzing ? 'Analyzing Situation...' : 'Generate Derived Needs ✨'}
                                    </button>
                                </div>

                                <AnimatePresence>
                                    {aiSuggestions.length > 0 && (
                                        <motion.div
                                            className="vd-ai-results"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                        >
                                            <h3>Suggested Derived Needs</h3>
                                            <div className="vd-ai-grid">
                                                {aiSuggestions.map((s, idx) => (
                                                    <div key={idx} className="vd-ai-card">
                                                        <div className="vd-ai-card-tag">{s.cat}</div>
                                                        <h4>{s.title}</h4>
                                                        <p>{s.desc}</p>
                                                        <div className="vd-ai-card-footer">
                                                            <span className="vd-ai-price">Est. ₹{s.amount.toLocaleString('en-IN')}</span>
                                                            <button
                                                                className="vd-ai-select-btn"
                                                                onClick={() => selectSuggestion(s)}
                                                            >
                                                                Use This →
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        )}

                        {/* Direct Form */}
                        {submissionMode === 'direct' && (
                            <motion.div
                                className="vd-form-modal"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button className="vd-modal-close" onClick={closeForm}>✕</button>
                                <button className="vd-back-btn" onClick={() => setSubmissionMode(aiSuggestions.length > 0 ? 'derived' : null)}>← Back</button>

                                <h2 className="vd-form-title">Submit a Community Need</h2>
                                <p className="vd-form-sub">Tell us what your village needs. Be specific — it helps fundraisers connect faster.</p>

                                <form className="vd-form" onSubmit={handleSubmit}>
                                    <div className="vd-form-row">
                                        <div className="form-group">
                                            <label>Village Name *</label>
                                            <input name="village_name" value={form.village_name} onChange={handleChange}
                                                placeholder="e.g. Rampur Village" required />
                                        </div>
                                        <div className="form-group">
                                            <label>District / State *</label>
                                            <input name="location" value={form.location} onChange={handleChange}
                                                placeholder="e.g. Madurai, Tamil Nadu" required />
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Category *</label>
                                        <div className="vd-cat-grid">
                                            {CATEGORIES.map(cat => (
                                                <button
                                                    type="button"
                                                    key={cat}
                                                    className={`vd-cat-option ${form.category === cat ? 'selected' : ''}`}
                                                    onClick={() => setForm(prev => ({ ...prev, category: cat }))}
                                                >
                                                    <span>{CATEGORY_ICONS[cat]}</span>
                                                    <span>{cat}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label>Need Title *</label>
                                        <input name="title" value={form.title} onChange={handleChange}
                                            placeholder="e.g. Clean drinking water pipeline for 200 families"
                                            required />
                                    </div>

                                    <div className="form-group">
                                        <label>Description *</label>
                                        <textarea name="description" value={form.description} onChange={handleChange}
                                            placeholder="Describe the problem in detail — how many people are affected, what the current situation is, and how this need will improve lives..."
                                            rows={4} required />
                                    </div>

                                    <div className="form-group">
                                        <label>Estimated Amount Needed (₹) *</label>
                                        <input type="number" name="amount_needed" value={form.amount_needed}
                                            onChange={handleChange} placeholder="e.g. 250000" min="1" required />
                                    </div>

                                    <button type="submit" className="vd-submit-btn" disabled={submitting}>
                                        {submitting ? 'Submitting...' : 'Submit for Review →'}
                                    </button>
                                </form>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
            <AnimatePresence>
                {activeChat && (
                    <ChatModal
                        need={activeChat}
                        onClose={() => setActiveChat(null)}
                    />
                )}
            </AnimatePresence>

            {/* Logout Confirmation */}
            <AnimatePresence>
                {showLogoutConfirm && (
                    <motion.div
                        className="vd-modal-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setShowLogoutConfirm(false)}
                    >
                        <motion.div
                            className="logout-confirm-box"
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="logout-icon">🏡</div>
                            <h3>Sign Out?</h3>
                            <p>Are you sure you want to end your session as a Champion?</p>
                            <div className="logout-actions">
                                <button className="logout-no" onClick={() => setShowLogoutConfirm(false)}>Stay</button>
                                <button className="logout-yes" onClick={handleSignOut}>Yes, Log Out</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
