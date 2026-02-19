import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoginModal from '../components/LoginModal';
import './HomePage.css';

export default function HomePage() {
    const { user, profile } = useAuth();
    const navigate = useNavigate();
    const [modalRole, setModalRole] = useState(null); // 'fundraiser' | 'village'

    useEffect(() => {
        if (user && profile) {
            navigate(profile.role === 'fundraiser' ? '/fundraiser' : '/village');
        }
    }, [user, profile, navigate]);

    return (
        <div className="home-root">
            {/* Background orbs */}
            <div className="orb orb-1" />
            <div className="orb orb-2" />
            <div className="orb orb-3" />

            <main className="home-main">
                {/* Hero */}
                <motion.div
                    className="hero"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                >
                    <span className="hero-badge">SDG Goal 17: Partnerships for the Goals</span>
                    <h1 className="hero-title">
                        Bridge to <span className="accent">Growth.</span>
                    </h1>
                    <p className="hero-sub">
                        Directly connecting village communities with the resources,
                        NGOs, and fundraisers needed to build a sustainable future.
                    </p>
                </motion.div>

                {/* Role Cards */}
                <motion.div
                    className="role-cards"
                    initial={{ opacity: 0, y: 60 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.9, delay: 0.3, ease: 'easeOut' }}
                >
                    {/* Fundraiser Card */}
                    <motion.div
                        className="role-card fundraiser-card"
                        whileHover={{ scale: 1.02, y: -8 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setModalRole('fundraiser')}
                    >
                        <div className="card-icon">🤝</div>
                        <h2 className="card-title">Become a Catalyst</h2>
                        <p className="card-desc">
                            NGOs and Change-Makers can browse verified village requirements
                            and provide the necessary funding or resources.
                        </p>
                        <div className="card-tags">
                            <span>Verified Needs</span>
                            <span>Impact Tracking</span>
                        </div>
                        <button className="card-btn fundraiser-btn">
                            Ignite Impact →
                        </button>
                    </motion.div>

                    <div className="or-divider">
                        <span>&</span>
                    </div>

                    {/* Village Card */}
                    <motion.div
                        className="role-card village-card"
                        whileHover={{ scale: 1.02, y: -8 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setModalRole('village')}
                    >
                        <div className="card-icon">🏡</div>
                        <h2 className="card-title">Champion Your Village</h2>
                        <p className="card-desc">
                            Village leaders can list their community's most urgent needs —
                            from water infrastructure to educational supplies.
                        </p>
                        <div className="card-tags">
                            <span>Direct Voice</span>
                            <span>Resource Access</span>
                        </div>
                        <button className="card-btn village-btn">
                            Voice Your Vision →
                        </button>
                    </motion.div>
                </motion.div>

                {/* Why B2G Section */}
                <motion.div
                    className="info-strip"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.8 }}
                >
                    <div className="info-item">
                        <h3>Verified Transparency</h3>
                        <p>Every need listed is verified by local authorities to ensure your help reaches the right hands.</p>
                    </div>
                    <div className="info-item">
                        <h3>Direct Impact</h3>
                        <p>B2G bypasses traditional bureaucracy, allowing resources to flow directly to village projects.</p>
                    </div>
                    <div className="info-item">
                        <h3>Sustainable Growth</h3>
                        <p>Focusing on long-term infrastructure and education projects for lasting community change.</p>
                    </div>
                </motion.div>
            </main>

            {/* Login Modal */}
            {modalRole && (
                <LoginModal
                    role={modalRole}
                    onClose={() => setModalRole(null)}
                />
            )}
        </div>
    );
}
