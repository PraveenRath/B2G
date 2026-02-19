import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import ChatModal from '../components/ChatModal';
import './FundraiserDashboard.css';

const CATEGORIES = ['All', 'Water & Sanitation', 'Education', 'Healthcare', 'Roads & Infrastructure', 'Agriculture', 'Electricity', 'Other'];

const CATEGORY_ICONS = {
    'Water & Sanitation': '💧',
    'Education': '📚',
    'Healthcare': '🏥',
    'Roads & Infrastructure': '🛣️',
    'Agriculture': '🌾',
    'Electricity': '⚡',
};

export default function FundraiserDashboard() {
    const { profile, signOut } = useAuth();
    const navigate = useNavigate();
    const [needs, setNeeds] = useState([]);
    const [filtered, setFiltered] = useState([]);
    const [activeCategory, setActiveCategory] = useState('All');
    const [loading, setLoading] = useState(true);
    const [donateModal, setDonateModal] = useState(null); // need object
    const [amount, setAmount] = useState('');
    const [message, setMessage] = useState('');
    const [donating, setDonating] = useState(false);
    const [activeChat, setActiveChat] = useState(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    useEffect(() => {
        fetchNeeds();
    }, []);

    useEffect(() => {
        if (activeCategory === 'All') setFiltered(needs);
        else setFiltered(needs.filter(n => n.category === activeCategory));
    }, [activeCategory, needs]);

    const fetchNeeds = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('village_needs')
                .select('*, submitted_by, profiles(name)')
                .in('status', ['verified', 'pending']) // Show both for testing/flow
                .order('created_at', { ascending: false });

            if (error) throw error;
            setNeeds(data ?? []);
        } catch (err) {
            console.error(err);
            toast.error('Failed to load needs.');
        } finally {
            setLoading(false);
        }
    };

    // ⚡ REAL-TIME MARKETPLACE UPDATES
    useEffect(() => {
        const channel = supabase
            .channel('marketplace-updates')
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'village_needs'
            }, (payload) => {
                console.log('✨ Marketplace Change Detected:', payload);
                fetchNeeds(); // Reload list to get full profile data
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const handleDonate = async (e) => {
        e.preventDefault();
        if (!amount || isNaN(amount) || Number(amount) <= 0) {
            toast.error('Enter a valid amount.');
            return;
        }
        setDonating(true);
        try {
            const { error: de } = await supabase.from('donations').insert({
                need_id: donateModal.id,
                donor_id: profile.id,
                amount: Number(amount),
                message,
            });
            if (de) throw de;

            const newRaised = (donateModal.amount_raised ?? 0) + Number(amount);
            const newStatus = newRaised >= donateModal.amount_needed ? 'funded' : 'verified';
            await supabase
                .from('village_needs')
                .update({ amount_raised: newRaised, status: newStatus })
                .eq('id', donateModal.id);

            toast.success(`₹${amount} donated successfully! Thank you 🙏`);
            setDonateModal(null);
            setAmount('');
            setMessage('');
            fetchNeeds();
        } catch (err) {
            toast.error(err.message ?? 'Donation failed.');
        } finally {
            setDonating(false);
        }
    };

    const handleSignOut = async () => {
        await signOut();
        navigate('/');
    };

    const progressPercent = (need) =>
        Math.min(100, Math.round(((need.amount_raised ?? 0) / need.amount_needed) * 100));

    return (
        <div className="fd-root">
            {/* Background */}
            <div className="fd-orb fd-orb-1" />
            <div className="fd-orb fd-orb-2" />

            {/* Navbar */}
            <nav className="fd-nav">
                <div className="fd-nav-brand">
                    <span className="fd-nav-logo">B2G</span>
                    <span className="fd-nav-tag">Fundraiser Portal</span>
                </div>
                <div className="fd-nav-right">
                    <span className="fd-nav-user">👤 {profile?.name ?? 'Fundraiser'}</span>
                    <button className="fd-signout" onClick={() => setShowLogoutConfirm(true)}>Sign Out</button>
                </div>
            </nav>

            <main className="fd-main">
                {/* Header */}
                <motion.div
                    className="fd-header"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7 }}
                >
                    <h1 className="fd-title">Village Needs <span className="fd-accent">Marketplace</span></h1>
                    <p className="fd-sub">Browse verified needs from communities across India. Fund what moves you.</p>
                </motion.div>

                {/* Category filters */}
                <motion.div
                    className="fd-filters"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                >
                    {CATEGORIES.map(cat => (
                        <button
                            key={cat}
                            className={`fd-filter-btn ${activeCategory === cat ? 'active' : ''}`}
                            onClick={() => setActiveCategory(cat)}
                        >
                            {CATEGORY_ICONS[cat] && <span>{CATEGORY_ICONS[cat]}</span>}
                            {cat}
                        </button>
                    ))}
                </motion.div>

                {/* Cards grid */}
                {loading ? (
                    <div className="fd-loading">
                        <div className="fd-spinner" />
                        <p>Loading village needs...</p>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="fd-empty">
                        <span>🌱</span>
                        <p>No verified needs in this category yet.</p>
                    </div>
                ) : (
                    <div className="fd-grid">
                        {filtered.map((need, i) => (
                            <motion.div
                                key={need.id}
                                className="fd-card"
                                initial={{ opacity: 0, y: 40 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.07 }}
                                whileHover={{ y: -5 }}
                            >
                                <div className="fd-card-top">
                                    <span className="fd-cat-badge">
                                        {CATEGORY_ICONS[need.category]} {need.category}
                                    </span>
                                    <span className={`fd-status ${need.status}`}>
                                        {need.status === 'pending' ? '🔍 Under Review' : need.status}
                                    </span>
                                </div>

                                <h3 className="fd-card-title">{need.title}</h3>
                                <p className="fd-card-village">📍 {need.village_name} · {need.location}</p>
                                <p className="fd-card-desc">{need.description}</p>

                                {/* Progress */}
                                <div className="fd-progress-wrap">
                                    <div className="fd-progress-bar">
                                        <div
                                            className="fd-progress-fill"
                                            style={{ width: `${progressPercent(need)}%` }}
                                        />
                                    </div>
                                    <div className="fd-progress-labels">
                                        <span className="fd-raised">₹{(need.amount_raised ?? 0).toLocaleString('en-IN')} raised</span>
                                        <span className="fd-goal">Goal: ₹{need.amount_needed.toLocaleString('en-IN')}</span>
                                    </div>
                                </div>

                                <div className="fd-card-meta">
                                    <span>By {need.profiles?.name ?? 'Community'}</span>
                                    <span>{progressPercent(need)}% funded</span>
                                </div>

                                <div className="fd-card-actions">
                                    <button
                                        className="fd-fund-btn"
                                        onClick={() => setDonateModal(need)}
                                        disabled={need.status === 'funded'}
                                    >
                                        {need.status === 'funded' ? '✅ Fully Funded' : 'Fund This Need →'}
                                    </button>
                                    <button
                                        className="fd-chat-btn"
                                        onClick={() => setActiveChat(need)}
                                    >
                                        💬 Chat
                                    </button>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </main>

            {/* Donate Modal */}
            {donateModal && (
                <motion.div
                    className="modal-overlay"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => setDonateModal(null)}
                >
                    <motion.div
                        className="donate-modal"
                        initial={{ scale: 0.9, opacity: 0, y: 30 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button className="modal-close-btn" onClick={() => setDonateModal(null)}>✕</button>
                        <h2 className="donate-title">Fund This Need</h2>
                        <p className="donate-need-title">{donateModal.title}</p>
                        <p className="donate-village">📍 {donateModal.village_name}</p>

                        <div className="donate-progress-info">
                            <span>₹{(donateModal.amount_raised ?? 0).toLocaleString('en-IN')} raised</span>
                            <span>of ₹{donateModal.amount_needed.toLocaleString('en-IN')}</span>
                        </div>

                        <form className="donate-form" onSubmit={handleDonate}>
                            <div className="form-group">
                                <label>Donation Amount (₹)</label>
                                <input
                                    type="number"
                                    placeholder="e.g. 5000"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    min="1"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Message (optional)</label>
                                <textarea
                                    placeholder="A word of encouragement..."
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    rows={3}
                                />
                            </div>
                            <button type="submit" className="donate-submit" disabled={donating}>
                                {donating ? 'Processing...' : `Donate ₹${amount || '—'}`}
                            </button>
                        </form>
                    </motion.div>
                </motion.div>
            )}
            {/* Chat Modal */}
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
                        className="modal-overlay"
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
                            <div className="logout-icon">🤝</div>
                            <h3>Sign Out?</h3>
                            <p>Are you sure you want to end your session as a Catalyst?</p>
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
