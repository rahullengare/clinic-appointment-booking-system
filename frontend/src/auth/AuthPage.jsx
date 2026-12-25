import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Stethoscope } from 'lucide-react'
import { registerUser, loginUser, getUsers } from '../services/store'

export function AuthPage({ mode, onLogin }) {
    const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const isRegister = mode === 'register';
    const submitButtonRef = React.useRef(null);

    const demoAccounts = getUsers().filter(u => (u.role === 'patient' || u.role === 'doctor') && ['patient@medicare.in', 'doctor@medicare.in'].includes(u.email));

    const set = (k) => (e) => {
        setError('');
        setForm({ ...form, [k]: e.target.value });
    };

    const fillDemoAccount = (email, password) => {
        setError('');
        setForm({ ...form, email, password });
        setTimeout(() => submitButtonRef.current?.focus(), 0);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (isRegister) {
            const phoneDigits = form.phone.replace(/\D/g, '');
            if (phoneDigits.length !== 10) {
                return setError('Phone number must be 10 digits.');
            }
        }
        setLoading(true);
        setError('');
        try {
            const res = isRegister ? await registerUser(form) : await loginUser(form.email, form.password);
            if (!res.ok) {
                setError(res.error);
                return;
            }
            onLogin(res.user);
            navigate(res.user.role === 'doctor' ? '/doctor/dashboard' : '/doctors');
        } catch (err) {
            setError('Cannot reach the server. Is the backend running?');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="ms-tabs" role="tablist" aria-label="Account">
                <button
                    type="button"
                    role="tab"
                    aria-selected={!isRegister}
                    onClick={() => navigate('/login')}
                >
                    Login
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={isRegister}
                    onClick={() => navigate('/register')}
                >
                    Sign up
                </button>
            </div>
            <div className="card auth-card">
                <h2 style={{ marginBottom: '1rem' }}>{isRegister ? 'Sign up as a patient' : 'Login'}</h2>
                {error && <p role="alert" style={{ color: '#b91c1c', marginBottom: '1rem' }}>{error}</p>}
                <form onSubmit={handleSubmit}>
                    {isRegister && <div className="form-group"><label>Name</label><input required value={form.name} onChange={set('name')} placeholder="Rahul Sharma" /></div>}
                    <div className="form-group"><label>Email</label><input type="email" required value={form.email} onChange={set('email')} placeholder="rahul@example.com" /></div>
                    {isRegister && <div className="form-group"><label>Phone</label><input type="tel" required value={form.phone} onChange={set('phone')} placeholder="9876543210" /></div>}
                    <div className="form-group"><label>Password</label><input type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="••••••••" /></div>
                    <button type="submit" ref={submitButtonRef} className="btn btn-full" disabled={loading}>{loading ? (isRegister ? 'Signing up...' : 'Signing in...') : (isRegister ? 'Sign up' : 'Login')}</button>
                </form>
                <p className="muted" style={{ marginTop: '1rem', textAlign: 'center' }}>
                    {isRegister ? <>Already registered? <Link to="/login">Login</Link></> : <>New patient? <Link to="/register">Sign up</Link></>}
                </p>
                <p className="muted" style={{ marginTop: '0.75rem', textAlign: 'center' }}>
                    Are you a doctor? <Link to="/book-hospital?tab=apply">Apply to join</Link>
                </p>
                {!isRegister && (
                    <>
                        <p className="muted" style={{ marginTop: '1.5rem', fontSize: '0.75rem', fontWeight: '500', color: '#64748b', textAlign: 'center' }}>
                            Click an account to fill the form
                        </p>
                        <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {demoAccounts.map((account) => {
                                const Icon = account.role === 'doctor' ? Stethoscope : User;
                                return (
                                    <button
                                        key={account.email}
                                        type="button"
                                        onClick={() => fillDemoAccount(account.email, account.password)}
                                        style={{
                                            width: '100%',
                                            padding: '0.75rem 1rem',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '0.5rem',
                                            backgroundColor: 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.75rem',
                                            fontSize: '0.875rem',
                                            color: '#374151',
                                            transition: 'all 0.2s',
                                            textAlign: 'left'
                                        }}
                                        className="demo-account-btn"
                                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
                                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                                    >
                                        <Icon size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
                                        <span style={{ fontWeight: '500', flexShrink: 0 }}>{account.role.charAt(0).toUpperCase() + account.role.slice(1)}</span>
                                        <span style={{ color: '#9ca3af' }}>—</span>
                                        <span style={{ wordBreak: 'break-word' }}>{account.email} / {account.password}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
        </>
    );
}