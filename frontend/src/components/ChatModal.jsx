import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import './ChatModal.css';

export default function ChatModal({ need, onClose }) {
    const { user, profile } = useAuth();
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [submittingMessage, setSubmittingMessage] = useState(false);
    const messagesEndRef = useRef(null);

    // State for the chat partner
    const [receiverId, setReceiverId] = useState(null);

    // Dynamic Recipient Detection
    useEffect(() => {
        if (!profile) return;

        console.log('👤 Current Profile:', profile.role, profile.id);
        console.log('📦 Need Data:', need.title, need.submitted_by);

        if (profile.role === 'fundraiser') {
            // Fundraisers always send to the village champion who submitted the need
            // Priority: direct ID, then fallback to any profile linked
            const target = need.submitted_by || need.profiles?.id;
            setReceiverId(target);
            if (!target) console.warn('⚠️ No receiver ID found for this need!');
        } else if (profile.role === 'village') {
            // Village Champions reply to the most recent catalyst who messaged them
            if (messages.length > 0) {
                const latestCatalystMessage = [...messages]
                    .reverse()
                    .find(m => m.sender_id !== profile.id);

                if (latestCatalystMessage) {
                    setReceiverId(latestCatalystMessage.sender_id);
                }
            }
        }
    }, [profile, messages, need.submitted_by, need.profiles]);

    useEffect(() => {
        if (profile) fetchMessages();

        // Subscribe to new messages
        const channel = supabase
            .channel(`chat-need-${need.id}`)
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'messages',
                filter: `need_id=eq.${need.id}`
            }, (payload) => {
                console.log('📬 New message received:', payload.new);
                setMessages(prev => {
                    // Prevent duplicate messages in state
                    const exists = prev.some(m => m.id === payload.new.id);
                    return exists ? prev : [...prev, payload.new];
                });
            })
            .subscribe((status) => {
                console.log(`🔌 Chat Subscription Status: ${status}`);
            });

        return () => {
            channel.unsubscribe();
        };
    }, [need.id, profile]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const fetchMessages = async () => {
        if (!profile || !need.id) return;
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .eq('need_id', need.id)
                .order('created_at', { ascending: true });

            if (error) throw error;
            setMessages(data || []);
        } catch (err) {
            console.error('Fetch error:', err);
            toast.error('Failed to load messages.');
        } finally {
            setLoading(false);
        }
    };

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const content = newMessage.trim();
        if (!content) return;

        if (!receiverId) {
            toast.error('Waiting for a connection... Only a Catalyst can initiate this chat.');
            return;
        }

        const tempId = crypto.randomUUID();
        const optimisticMessage = {
            id: tempId,
            need_id: need.id,
            sender_id: profile.id,
            receiver_id: receiverId,
            content: content,
            created_at: new Date().toISOString()
        };

        // Optimistic Update
        setMessages(prev => [...prev, optimisticMessage]);
        setNewMessage('');

        setSubmittingMessage(true);

        try {
            const { error, data } = await supabase.from('messages').insert({
                need_id: need.id,
                sender_id: profile.id,
                receiver_id: receiverId,
                content: content,
            }).select().single();

            if (error) throw error;

            // Update the optimistic message with the real one from DB
            setMessages(prev => prev.map(m => m.id === tempId ? data : m));
        } catch (err) {
            console.error('Send error:', err);
            toast.error('Message failed to send.');
            // Remove the failed message
            setMessages(prev => prev.filter(m => m.id !== tempId));
        } finally {
            setSubmittingMessage(false);
        }
    };

    return (
        <motion.div
            className="chat-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
        >
            <motion.div
                className="chat-box"
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 50, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="chat-header">
                    <div className="chat-title">
                        <h3>{need.title}</h3>
                        <p>📍 {need.village_name}</p>
                    </div>
                    <button className="chat-close" onClick={onClose}>✕</button>
                </div>

                <div className="chat-messages">
                    {loading ? (
                        <div className="chat-loading">Loading chat...</div>
                    ) : messages.length === 0 ? (
                        <div className="chat-empty">No messages yet. Start the conversation!</div>
                    ) : (
                        messages.map((m) => (
                            <div
                                key={m.id}
                                className={`message-bubble ${m.sender_id === profile.id ? 'sent' : 'received'}`}
                            >
                                <div className="message-content">{m.content}</div>
                                <div className="message-time">
                                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <form className="chat-input-area" onSubmit={handleSendMessage}>
                    <input
                        type="text"
                        placeholder={receiverId || profile.role === 'fundraiser' ? "Type your message..." : "Waiting for Catalyst to start chat..."}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        disabled={loading && messages.length === 0}
                    />
                    <button type="submit" disabled={!newMessage.trim() || (!receiverId && profile.role === 'village')}>
                        {submittingMessage ? '...' : 'Send'}
                    </button>
                </form>
            </motion.div>
        </motion.div>
    );
}
