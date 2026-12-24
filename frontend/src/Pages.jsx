import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getApprovedDoctors, registerUser, loginUser, findDoctor, getReviews, getAverageRating, addReview, hasReviewed, getClinicAppointments, getUsers, hasActiveAppointmentWithDoctor, hasAppointmentWithin90Minutes, getConflictingAppointment } from './store';
import { Phone, Star, User, Stethoscope } from 'lucide-react';
import { useToast } from './components/ToastProvider';
import ConfirmDialog from './components/ConfirmDialog';
import { useUser } from './contexts/UserContext';

const SPECS = ['Cardiologist', 'Dermatologist', 'Pediatrician', 'Orthopedic Surgeon', 'General Physician', 'Gynecologist', 'ENT Specialist'];


const SLOTS = ["10:00 AM", "11:30 AM", "02:00 PM", "04:30 PM", "06:00 PM"];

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
    );
}

function SlotModal({ title, doctor, onClose, onSave, existingAppointments = [], ignoreAppointmentId = null, currentAppointment = null }) {
    const { showToast } = useToast()
    const { user } = useUser()
    const today = new Date().toISOString().split('T')[0];
    const [date, setDate] = useState(currentAppointment ? currentAppointment.date : today);
    const [slot, setSlot] = useState(currentAppointment ? currentAppointment.slot : '');
    const [reason, setReason] = useState(currentAppointment ? currentAppointment.reason || '' : '');
    const [freshDoctor, setFreshDoctor] = useState(doctor);
    const [blockReason, setBlockReason] = useState(null);

    useEffect(() => {
        const updated = findDoctor(doctor.id);
        if (updated && JSON.stringify(updated.weeklyAvailability) !== JSON.stringify(doctor.weeklyAvailability)) {
            setFreshDoctor(updated);
        }
    }, [doctor.id]);

    const to24 = (t) => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return [h, m] }
    const fmt = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    const to12 = (h, m) => {
        const ap = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
    }

    const getWeekday = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { weekday: 'long' });
    };

    const getWorkingDays = () => {
        if (!freshDoctor.weeklyAvailability || freshDoctor.weeklyAvailability.length === 0) return 'Not available';
        const days = freshDoctor.weeklyAvailability.map(a => a.day);
        const dayMap = { 'Monday': 'Mon', 'Tuesday': 'Tue', 'Wednesday': 'Wed', 'Thursday': 'Thu', 'Friday': 'Fri', 'Saturday': 'Sat', 'Sunday': 'Sun' };
        return days.map(d => dayMap[d] || d).join(', ');
    };

    const findNextAvailableDate = () => {
        let checkDate = new Date(today);
        for (let i = 0; i < 30; i++) {
            const dateStr = checkDate.toISOString().split('T')[0];
            const weekday = getWeekday(dateStr);
            const availability = doctor.weeklyAvailability?.find(a => a.day === weekday);
            if (availability) {
                const [startH, startM] = availability.start.split(':').map(Number);
                const [endH, endM] = availability.end.split(':').map(Number);
                const slotMinutes = availability.slotMinutes || 30;
                const startTotal = startH * 60 + startM;
                const endTotal = endH * 60 + endM;
                
                for (let time = startTotal; time + slotMinutes <= endTotal; time += slotMinutes) {
                    const h = Math.floor(time / 60);
                    const m = time % 60;
                    const slotStr = to12(h, m);
                    const slotStart = fmt(h, m);
                    
                    const isTaken = existingAppointments.some((a) => {
                        if (ignoreAppointmentId && a.id === ignoreAppointmentId) return false;
                        if (a.status === 'Cancelled') return false;
                        return a.date === dateStr && a.slotStart === slotStart;
                    });
                    
                    const isPast = dateStr === today;
                    if (isPast) {
                        const now = new Date();
                        const slotTime = new Date();
                        slotTime.setHours(h, m, 0, 0);
                        if (slotTime < now) continue;
                    }
                    
                    if (!isTaken) return dateStr;
                }
            }
            checkDate.setDate(checkDate.getDate() + 1);
        }
        return today;
    };

    useEffect(() => {
        if (!currentAppointment) {
            const nextDate = findNextAvailableDate();
            setDate(nextDate);
        }
    }, [freshDoctor, existingAppointments, currentAppointment]);

    const generateSlots = () => {
        const weekday = getWeekday(date);
        const availability = freshDoctor.weeklyAvailability?.find(a => a.day === weekday);
        if (!availability) return [];

        const [startH, startM] = availability.start.split(':').map(Number);
        const [endH, endM] = availability.end.split(':').map(Number);
        const slotMinutes = availability.slotMinutes || 30;

        const startTotal = startH * 60 + startM;
        const endTotal = endH * 60 + endM;
        const slots = [];

        for (let time = startTotal; time + slotMinutes <= endTotal; time += slotMinutes) {
            const h = Math.floor(time / 60);
            const m = time % 60;
            slots.push(to12(h, m));
        }
        return slots;
    };

    const isSlotTaken = (slotStr) => {
        const [h, m] = to24(slotStr);
        const slotStart = fmt(h, m);
        return existingAppointments.some((a) => {
            if (ignoreAppointmentId && a.id === ignoreAppointmentId) return false;
            if (a.status === 'Cancelled') return false;
            return a.date === date && a.slotStart === slotStart;
        });
    };

    const isPastSlot = (slotStr) => {
        if (date !== today) return false;
        const [h, m] = to24(slotStr);
        const now = new Date();
        const slotTime = new Date();
        slotTime.setHours(h, m, 0, 0);
        return slotTime < now;
    };

    const isSlotBlocked = (slotStr) => {
        if (!user || user.role !== 'patient') return false;

        try {
            const [h, m] = to24(slotStr);
            const slotStart = fmt(h, m);

            const conflict = getConflictingAppointment(user.email, freshDoctor.id, date, slotStart, ignoreAppointmentId);
            if (conflict) {
                return { blocked: true, conflict };
            }
        } catch (e) {
            console.error('Error checking if slot is blocked:', e);
        }

        return { blocked: false };
    };

    const availableSlots = (() => {
        try {
            return generateSlots().filter(s => {
                if (isSlotTaken(s) || isPastSlot(s)) return false;
                const blockResult = isSlotBlocked(s);
                return !blockResult.blocked;
            });
        } catch (e) {
            console.error('Error filtering slots:', e);
            return [];
        }
    })();

    const getBlockReason = () => {
        if (!user || user.role !== 'patient') return null;

        try {
            const conflict = getConflictingAppointment(user.email, freshDoctor.id, date, null, ignoreAppointmentId);
            if (conflict) {
                const [year, month, day] = conflict.appointment.date.split('-');
                const [h, m] = conflict.appointment.slotStart.split(':');
                const period = h >= 12 ? 'PM' : 'AM';
                const hour = h % 12 || 12;
                const timeStr = `${hour}:${String(m).padStart(2, '0')} ${period}`;

                if (conflict.type === 'same_doctor') {
                    return `No bookable slots on this date. You already have an appointment at ${timeStr}.`;
                } else {
                    return `No bookable slots on this date. You already have an appointment at ${timeStr}.`;
                }
            }
        } catch (e) {
            console.error('Error getting block reason:', e);
        }

        return 'No slots available on this day';
    };

    const isSameAsCurrent = currentAppointment && date === currentAppointment.date && slot === currentAppointment.slot;
    const isReschedule = currentAppointment !== null;
    const canConfirm = !isReschedule || !isSameAsCurrent;

    const submit = () => {
        if (!date || !slot) {
            showToast('Please pick a date and time slot.', 'warning')
            return;
        }
        if (isReschedule && isSameAsCurrent) {
            showToast('Please select a different slot to reschedule.', 'warning')
            return;
        }
        if (isSlotTaken(slot)) {
            showToast('That slot was just booked. Please pick another time.', 'error')
            return;
        }
        const [h, m] = to24(slot);
        const slotStart = fmt(h, m);
        const conflict = getConflictingAppointment(user?.email, freshDoctor.id, date, slotStart, ignoreAppointmentId);
        if (conflict) {
            const [ch, cm] = conflict.appointment.slotStart.split(':');
            const period = ch >= 12 ? 'PM' : 'AM';
            const hour = ch % 12 || 12;
            const timeStr = `${hour}:${String(cm).padStart(2, '0')} ${period}`;
            if (conflict.type === 'same_doctor') {
                showToast(`You already have an appointment with this doctor at ${timeStr}. Cancel or reschedule it first.`, 'error');
            } else {
                showToast(`This slot is within 90 minutes of another appointment at ${timeStr}.`, 'error');
            }
            return;
        }
        onSave(date, slot, reason);
    };

    return (
        <div className="modal-bg">
            <div className="modal">
                <h3>{title}</h3>
                <p className="muted">{freshDoctor.name} ({freshDoctor.specialization})</p>
                <div style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '500', display: 'inline-block', marginTop: '0.5rem' }}>
                    Fee: ₹{freshDoctor.fee}
                </div>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label>Pick Date</label>
                    <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem' }}>Available: {getWorkingDays()}</p>
                </div>
                <label>Available Time Slots</label>
                {availableSlots.length === 0 ? (
                    <p style={{ color: '#dc2626', fontSize: '0.9rem', marginTop: '0.5rem' }}>{getBlockReason() || 'No slots available on this day'}</p>
                ) : (
                    <div className="slots">
                        {availableSlots.map((s) => (
                            <button key={s} type="button" className={`slot ${slot === s ? 'selected' : ''}`} onClick={() => setSlot(s)}>{s}</button>
                        ))}
                    </div>
                )}
                <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label>Reason for visit (optional)</label>
                    <input
                        type="text"
                        value={reason}
                        onChange={(e) => {
                            if (e.target.value.length <= 120) setReason(e.target.value);
                        }}
                        placeholder="e.g. chest pain, skin rash"
                        maxLength={120}
                    />
                    <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.25rem' }}>{reason.length}/120 characters</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                    <button type="button" className="btn" style={{ flex: 1, backgroundColor: '#2563eb', opacity: slot && canConfirm ? 1 : 0.5, cursor: slot && canConfirm ? 'pointer' : 'not-allowed' }} disabled={!slot || !canConfirm} onClick={submit}>Confirm</button>
                    <button type="button" className="btn" style={{ backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' }} onClick={onClose}>Cancel</button>
                </div>
            </div>
        </div>
    );
}

export function DoctorsPage({ user, onBook, existingAppointments = [] }) {
    const { showToast } = useToast()
    const [search, setSearch] = useState('');
    const [spec, setSpec] = useState('');
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [doctors, setDoctors] = useState(getApprovedDoctors());
    const navigate = useNavigate();

    useEffect(() => {
        setDoctors(getApprovedDoctors());
    }, []);

    const filtered = doctors.filter((d) =>
        d.name.toLowerCase().includes(search.toLowerCase()) && (spec === '' || d.specialization === spec)
    );

    const openModal = (doc) => {
        if (!user || user.role !== 'patient') {
            showToast('Please login as a patient to book a slot.', 'warning')
            return navigate('/login');
        }
        setSelectedDoc(doc);
    };

    return (
        <div className="mc-page-wrapper">
            <h2 style={{ marginBottom: '1rem' }}>Find Doctors & Book Slot</h2>
            <div className="filters">
                <input placeholder="Search by doctor name..." value={search} onChange={(e) => setSearch(e.target.value)} />
                <select value={spec} onChange={(e) => setSpec(e.target.value)}>
                    <option value="">All Specializations</option>
                    {SPECS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
            </div>
            <div className="grid">
                {filtered.map((doc) => {
                    const hasAvailability = doc.weeklyAvailability && doc.weeklyAvailability.length > 0;
                    return (
                        <div key={doc.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <span className="tag">{doc.specialization}</span>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', margin: 0 }}>{doc.name}</h3>
                            {doc.hospitalName && (
                                <p style={{ fontSize: '0.875rem', color: '#64748b', margin: 0 }}>{doc.hospitalName}</p>
                            )}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                                <span style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '500' }}>
                                    Fee: ₹{doc.fee}
                                </span>
                                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{doc.experienceYears} yrs exp</span>
                            </div>
                            {doc.receptionPhone && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: '#64748b' }}>
                                    <Phone size={14} />
                                    <span>{doc.receptionPhone}</span>
                                </div>
                            )}
                            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                                {hasAvailability ? (
                                    <button className="btn btn-full" style={{ backgroundColor: '#14b8a6', flex: 1 }} onClick={() => openModal(doc)}>Book Appointment</button>
                                ) : (
                                    <button className="btn btn-full" disabled style={{ backgroundColor: '#e5e7eb', color: '#9ca3af', cursor: 'not-allowed', flex: 1 }}>Not accepting bookings</button>
                                )}
                                <button className="btn" style={{ backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }} onClick={() => navigate(`/doctors/${doc.id}/reviews`)}>Reviews</button>
                            </div>
                        </div>
                    );
                })}
            </div>
            {selectedDoc && (
                <SlotModal
                    title="Book Appointment"
                    doctor={selectedDoc}
                    existingAppointments={existingAppointments}
                    onClose={() => setSelectedDoc(null)}
                    onSave={(date, slot, reason) => {
                        const err = onBook(selectedDoc, date, slot, reason);
                        if (err) return;
                        setSelectedDoc(null);
                        navigate('/patient/appointments');
                    }}
                />
            )}
        </div>
    );
}

export function AppointmentsPage({ list, onReschedule, onCancel, existingAppointments = [] }) {
    const { user } = useUser()
    const { showToast } = useToast()
    const [editAppt, setEditAppt] = useState(null);
    const [confirmAppt, setConfirmAppt] = useState(null);
    const [reviewAppt, setReviewAppt] = useState(null);
    const [appointments, setAppointments] = useState(list);
    const doctors = getApprovedDoctors();

    const loadAppointments = () => {
        const allAppointments = getClinicAppointments().filter((a) => a.patientEmail === user?.email);
        const sortedAppointments = [...allAppointments].sort((a, b) => {
            const aStatus = a.status;
            const bStatus = b.status;

            const activeStatuses = ['Pending', 'Confirmed'];
            const inactiveStatuses = ['Completed', 'Cancelled'];

            const aIsActive = activeStatuses.includes(aStatus);
            const bIsActive = activeStatuses.includes(bStatus);

            if (aIsActive && !bIsActive) return -1;
            if (!aIsActive && bIsActive) return 1;

            const aDateTime = new Date(`${a.date}T${a.slotStart}`);
            const bDateTime = new Date(`${b.date}T${b.slotStart}`);

            if (aIsActive && bIsActive) {
                return aDateTime - bDateTime;
            }

            return bDateTime - aDateTime;
        });
        setAppointments(sortedAppointments);
    };

    useEffect(() => {
        loadAppointments();
        const handleStorageChange = () => loadAppointments();
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [user?.email]);

    const getDoctorInfo = (doctorId) => {
        const doctor = doctors.find(d => String(d.id) === String(doctorId));
        return doctor || {
            name: 'Unknown doctor',
            specialization: '—',
            fee: 0,
            weeklyAvailability: []
        };
    };

    const formatSlot = (slotStart) => {
        if (!slotStart) return '—';
        const [h, m] = slotStart.split(':').map(Number);
        const period = h >= 12 ? 'PM' : 'AM';
        const hour = h % 12 || 12;
        return `${hour}:${String(m).padStart(2, '0')} ${period}`;
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [year, month, day] = dateStr.split('-');
        return `${day}-${month}-${year}`;
    };

    const handleCancel = (appt) => {
        setConfirmAppt(appt);
    };

    const confirmCancel = () => {
        if (confirmAppt) {
            onCancel(confirmAppt.id);
            setConfirmAppt(null);
            loadAppointments();
        }
    };

    return (
        <div className="mc-page-wrapper">
            <h2 style={{ marginBottom: '1rem' }}>My Appointments</h2>
            {appointments.length === 0 ? <div className="card">No appointments found.</div> : appointments.map((a) => {
                const doctorInfo = getDoctorInfo(a.doctorId);
                const slotDisplay = formatSlot(a.slotStart);
                return (
                <div key={a.id} className="card appt-row">
                    <div>
                        <h3>{doctorInfo.name} ({doctorInfo.specialization})</h3>
                        <p className="muted">Date: <strong>{formatDate(a.date)}</strong> • Slot: <strong>{slotDisplay}</strong></p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <span className={`status ${a.status}`}>{a.status}</span>
                        {(a.status === 'Pending' || a.status === 'Confirmed') && (
                            <>
                                <button className="btn btn-outline" onClick={() => setEditAppt(a)}>Reschedule</button>
                                <button className="btn btn-danger" onClick={() => handleCancel(a)}>Cancel</button>
                            </>
                        )}
                        {a.status === 'Completed' && (
                            hasReviewed(a.id) ? (
                                <span style={{ color: '#64748b', fontSize: '0.875rem' }}>Reviewed</span>
                            ) : (
                                <button className="btn" style={{ backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }} onClick={() => setReviewAppt(a)}>Write a review</button>
                            )
                        )}
                    </div>
                </div>
            );
            })}
            {editAppt && (
                <SlotModal
                    title="Reschedule Slot"
                    doctor={getDoctorInfo(editAppt.doctorId)}
                    existingAppointments={existingAppointments}
                    ignoreAppointmentId={editAppt.id}
                    currentAppointment={{ ...editAppt, slot: formatSlot(editAppt.slotStart), reason: editAppt.reason || '' }}
                    onClose={() => setEditAppt(null)}
                    onSave={(date, slot, reason) => {
                        const err = onReschedule(editAppt.id)(date, slot, reason);
                        if (err) return;
                        setEditAppt(null);
                        loadAppointments();
                    }}
                />
            )}
            {confirmAppt && (
                <ConfirmDialog
                    title="Cancel Appointment"
                    message={`Cancel this appointment with ${getDoctorInfo(confirmAppt.doctorId).name} on ${formatDate(confirmAppt.date)} at ${formatSlot(confirmAppt.slotStart)}?`}
                    onConfirm={confirmCancel}
                    onCancel={() => setConfirmAppt(null)}
                />
            )}
            {reviewAppt && (
                <ReviewModal
                    appointment={{ ...reviewAppt, doctorName: getDoctorInfo(reviewAppt.doctorId).name, specialization: getDoctorInfo(reviewAppt.doctorId).specialization }}
                    onClose={() => setReviewAppt(null)}
                    onSubmit={() => {
                        setReviewAppt(null);
                        showToast('Review submitted successfully', 'success');
                        loadAppointments();
                    }}
                />
            )}
        </div>
    );
}

function ReviewModal({ appointment, onClose, onSubmit }) {
    const { showToast } = useToast()
    const { user } = useUser()
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState('');

    const handleSubmit = () => {
        if (rating === 0) {
            showToast('Please select a rating', 'warning');
            return;
        }
        if (hasReviewed(appointment.id)) {
            showToast('You have already reviewed this appointment', 'error');
            return;
        }
        addReview({
            doctorId: appointment.doctorId,
            appointmentId: appointment.id,
            patientEmail: user.email,
            patientName: user.name,
            rating,
            comment
        });
        onSubmit();
    };

    return (
        <div className="modal-bg">
            <div className="modal" style={{ maxWidth: '400px' }}>
                <h3>Write a Review</h3>
                <p className="muted">{appointment.doctorName} ({appointment.specialization})</p>
                <div style={{ marginTop: '1rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>Rating</label>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                                key={star}
                                size={24}
                                style={{ cursor: 'pointer', color: star <= rating ? '#F59E0B' : '#d1d5db' }}
                                onClick={() => setRating(star)}
                            />
                        ))}
                    </div>
                </div>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label>Comment</label>
                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share your experience..."
                        rows={3}
                        style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', resize: 'vertical' }}
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                    <button type="button" className="btn" style={{ flex: 1, backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' }} onClick={onClose}>Cancel</button>
                    <button type="button" className="btn" style={{ flex: 1, backgroundColor: '#2563eb' }} onClick={handleSubmit}>Submit</button>
                </div>
            </div>
        </div>
    );
}

export function ReviewsPage() {
    const { id } = useParams();
    const doctor = findDoctor(Number(id));
    const navigate = useNavigate();
    const reviews = doctor ? getReviews(doctor.id) : [];
    const avgRating = doctor ? getAverageRating(doctor.id) : 0;

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [year, month, day] = dateStr.split('-');
        return `${day}-${month}-${year}`;
    };

    if (!doctor) {
        return (
            <div className="mc-page-wrapper">
                <p>Doctor not found.</p>
                <Link to="/doctors">Back to doctors</Link>
            </div>
        );
    }

    return (
        <div className="mc-page-wrapper">
            <Link to="/doctors" style={{ display: 'inline-block', marginBottom: '1rem', color: '#2563eb', textDecoration: 'none' }}>← Back to doctors</Link>
            <h2 style={{ marginBottom: '0.5rem' }}>{doctor.name}</h2>
            <p className="muted" style={{ marginBottom: '1rem' }}>{doctor.specialization}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '0.125rem' }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} size={20} style={{ color: star <= Math.round(avgRating) ? '#F59E0B' : '#d1d5db' }} />
                    ))}
                </div>
                <span style={{ fontWeight: '600', fontSize: '1.1rem' }}>{avgRating}</span>
                <span style={{ color: '#64748b' }}>({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
            </div>
            {reviews.length === 0 ? (
                <div className="card">No reviews yet.</div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {reviews.map((review) => (
                        <div key={review.id} className="card" style={{ padding: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <span style={{ fontWeight: '600' }}>{review.patientName}</span>
                                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>{formatDate(review.date)}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '0.125rem', marginBottom: '0.5rem' }}>
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <Star key={star} size={16} style={{ color: star <= review.rating ? '#F59E0B' : '#d1d5db' }} />
                                ))}
                            </div>
                            <p style={{ margin: 0, color: '#374151' }}>{review.comment}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}