import { useState, useEffect } from 'react'
import { getApprovedDoctors, hasReviewed, getClinicAppointments, startMs, isHistory, fetchPatientAppointments, cancelPatientAppointment, reschedulePatientAppointment } from '../../services/store'
import { useToast } from '../../shared/components/ToastProvider'
import ConfirmDialog from '../../shared/components/ConfirmDialog'
import { useUser } from '../../shared/context/UserContext'
import { SlotModal } from '../components/SlotModal'
import { ReviewModal } from '../components/ReviewModal'

export function AppointmentsPage({ list, onReschedule, onCancel, existingAppointments = [] }) {
    const { user } = useUser()
    const { showToast } = useToast()
    const [editAppt, setEditAppt] = useState(null);
    const [confirmAppt, setConfirmAppt] = useState(null);
    const [reviewAppt, setReviewAppt] = useState(null);
    const [appointments, setAppointments] = useState(list);
    const [tab, setTab] = useState('active');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const doctors = getApprovedDoctors();

    const loadAppointments = async () => {
        setLoading(true);
        setError('');
        const USE_API = import.meta.env.VITE_USE_API === 'true';
        if (USE_API) {
            try {
                const result = await fetchPatientAppointments();
                if (result.ok) {
                    setAppointments(result.appointments);
                } else {
                    setError(result.error || 'Failed to load appointments');
                }
            } catch (err) {
                setError('Cannot reach the server. Is the backend running?');
            }
        } else {
            setAppointments(getClinicAppointments().filter((a) => a.patientEmail === user?.email));
        }
        setLoading(false);
    };

    useEffect(() => {
        if (user?.email) {
            loadAppointments();
        }
        const handleStorageChange = () => {
            const USE_API = import.meta.env.VITE_USE_API === 'true';
            if (!USE_API) loadAppointments();
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [user?.email]);

    const getDoctorInfo = (appointment) => {
        // If appointment has populated doctor info from backend, use it
        if (appointment.doctorName) {
            return {
                name: appointment.doctorName,
                specialization: appointment.doctorSpecialization || '—',
                fee: appointment.fee || 0,
                weeklyAvailability: appointment.weeklyAvailability || []
            };
        }
        // Otherwise fall back to local doctors list
        const doctor = doctors.find(d => String(d.id) === String(appointment.doctorId));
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

    const confirmCancel = async () => {
        if (confirmAppt) {
            const USE_API = import.meta.env.VITE_USE_API === 'true';
            if (USE_API) {
                try {
                    const result = await cancelPatientAppointment(confirmAppt.id);
                    if (result.ok) {
                        showToast('Appointment cancelled successfully', 'success');
                        loadAppointments();
                    } else {
                        showToast(result.error || 'Failed to cancel appointment', 'error');
                    }
                } catch (err) {
                    showToast('Cannot reach the server. Is the backend running?', 'error');
                }
            } else {
                onCancel(confirmAppt.id);
                loadAppointments();
            }
            setConfirmAppt(null);
        }
    };

    const sorted = [...appointments].sort((a, b) => startMs(a) - startMs(b));
    const active = sorted.filter((a) => !isHistory(a));
    const history = sorted.filter(isHistory).reverse();
    const shown = tab === 'history' ? history : active;

    if (loading) {
        return (
            <div className="mc-page-wrapper">
                <p>Loading appointments...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mc-page-wrapper">
                <p style={{ color: '#dc2626' }}>{error}</p>
            </div>
        );
    }

    return (
        <div className="mc-page-wrapper">
            <h2 style={{ marginBottom: '1rem' }}>My Appointments</h2>
            <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1rem' }}>
                <button className={`btn ${tab === 'active' ? '' : 'btn-outline'}`} onClick={() => setTab('active')}>Active ({active.length})</button>
                <button className={`btn ${tab === 'history' ? '' : 'btn-outline'}`} onClick={() => setTab('history')}>History ({history.length})</button>
            </div>
            {shown.length === 0 ? <div className="card">{tab === 'history' ? 'No past appointments yet. Visits move here 1 hour 30 minutes after the slot time.' : 'No active appointments. Book one from Find Doctors.'}</div> : shown.map((a) => {
                const doctorInfo = getDoctorInfo(a);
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
                    doctor={getDoctorInfo(editAppt)}
                    existingAppointments={existingAppointments}
                    ignoreAppointmentId={editAppt.id}
                    currentAppointment={{ ...editAppt, slot: formatSlot(editAppt.slotStart), reason: editAppt.reason || '' }}
                    onClose={() => setEditAppt(null)}
                    onSave={async (date, slot, reason) => {
                        const USE_API = import.meta.env.VITE_USE_API === 'true';
                        // Convert 12-hour format to 24-hour format for backend
                        const to24 = (t) => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return [h, m] }
                        const fmt = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
                        const [h, m] = to24(slot);
                        const slotStart = fmt(h, m);

                        if (USE_API) {
                            try {
                                const result = await reschedulePatientAppointment(editAppt.id, date, slotStart, reason);
                                if (result.ok) {
                                    showToast('Appointment rescheduled successfully', 'success');
                                    setEditAppt(null);
                                    loadAppointments();
                                    return null;
                                } else {
                                    return result.error || 'Failed to reschedule appointment';
                                }
                            } catch (err) {
                                return 'Cannot reach the server. Is the backend running?';
                            }
                        } else {
                            const err = onReschedule(editAppt.id)(date, slot, reason);
                            if (err) return err;
                            setEditAppt(null);
                            loadAppointments();
                            return null;
                        }
                    }}
                />
            )}
            {confirmAppt && (
                <ConfirmDialog
                    title="Cancel Appointment"
                    message={`Cancel this appointment with ${getDoctorInfo(confirmAppt).name} on ${formatDate(confirmAppt.date)} at ${formatSlot(confirmAppt.slotStart)}?`}
                    onConfirm={confirmCancel}
                    onCancel={() => setConfirmAppt(null)}
                />
            )}
            {reviewAppt && (
                <ReviewModal
                    appointment={{ ...reviewAppt, doctorName: getDoctorInfo(reviewAppt).name, specialization: getDoctorInfo(reviewAppt).specialization }}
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
