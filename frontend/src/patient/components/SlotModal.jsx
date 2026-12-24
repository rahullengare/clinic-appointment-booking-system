import { useState, useEffect } from 'react'
import { findDoctor } from '../../services/store'
import { apiGet } from '../../services/api'
import { useToast } from '../../shared/components/ToastProvider'
import { useUser } from '../../shared/context/UserContext'

export function SlotModal({ title, doctor, onClose, onSave, existingAppointments = [], ignoreAppointmentId = null, currentAppointment = null }) {
    const { showToast } = useToast()
    const { user } = useUser()
    const today = new Date().toISOString().split('T')[0];
    const [date, setDate] = useState(currentAppointment ? currentAppointment.date : today);
    const [slot, setSlot] = useState(currentAppointment ? currentAppointment.slot : '');
    const [reason, setReason] = useState(currentAppointment ? currentAppointment.reason || '' : '');
    const [freshDoctor, setFreshDoctor] = useState(doctor);
    const [errorMessage, setErrorMessage] = useState('');
    const [takenSlots, setTakenSlots] = useState([]);
    const [blockedSlots, setBlockedSlots] = useState([]);
    const [loadingSlots, setLoadingSlots] = useState(false);

    useEffect(() => {
        // Immediately set the passed doctor to ensure slots load on modal open
        setFreshDoctor(doctor);
        // Then try to find doctor in local list by comparing IDs as strings
        const updated = findDoctor(doctor.id);
        if (updated && JSON.stringify(updated.weeklyAvailability) !== JSON.stringify(doctor.weeklyAvailability)) {
            setFreshDoctor(updated);
        }
    }, [doctor.id, doctor.weeklyAvailability]);

    // Fetch taken and blocked slots from backend
    useEffect(() => {
        const fetchSlots = async () => {
            const USE_API = import.meta.env.VITE_USE_API === 'true';
            if (USE_API && user && user.id) {
                setLoadingSlots(true);
                try {
                    const patientId = user.userId || user.id;
                    const ignoreId = ignoreAppointmentId || '';
                    const result = await apiGet(`/doctors/${doctor.id}/slots?date=${date}&patientId=${patientId}&ignoreId=${ignoreId}`);
                    if (result.taken) setTakenSlots(result.taken);
                    if (result.blocked) setBlockedSlots(result.blocked);
                } catch (err) {
                    console.error('Failed to fetch slots:', err);
                } finally {
                    setLoadingSlots(false);
                }
            } else {
                // Browser mode: use existingAppointments
                setTakenSlots([]);
                setBlockedSlots([]);
            }
        };
        fetchSlots();
    }, [date, doctor.id, user?.id, ignoreAppointmentId]);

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
            const availability = freshDoctor.weeklyAvailability?.find(a => a.day === weekday);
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
        return takenSlots.includes(slotStart);
    };

    const isSlotBlocked = (slotStr) => {
        const [h, m] = to24(slotStr);
        const slotStart = fmt(h, m);
        return blockedSlots.includes(slotStart);
    };

    const isPastSlot = (slotStr) => {
        if (date !== today) return false;
        const [h, m] = to24(slotStr);
        const now = new Date();
        const slotTime = new Date();
        slotTime.setHours(h, m, 0, 0);
        return slotTime < now;
    };

    const allSlots = generateSlots();

    const availableSlots = allSlots.filter(s => {
        if (isPastSlot(s)) return false;
        const [h, m] = to24(s);
        const slotStart = fmt(h, m);
        // Check if slot is taken or blocked by backend
        if (takenSlots.includes(slotStart)) return false;
        if (blockedSlots.includes(slotStart)) return false;
        return true;
    });

    const getBlockReason = () => {
        if (allSlots.length === 0) return 'No slots available on this day';
        if (availableSlots.length === 0 && allSlots.length > 0) return 'No bookable slots on this date';
        return 'No slots available on this day';
    };

    const isSameAsCurrent = currentAppointment && date === currentAppointment.date && slot === currentAppointment.slot;
    const isReschedule = currentAppointment !== null;
    const canConfirm = !isReschedule || !isSameAsCurrent;

    const submit = async () => {
        setErrorMessage('');
        if (!date || !slot) {
            setErrorMessage('Please pick a date and time slot.');
            return;
        }
        if (isReschedule && isSameAsCurrent) {
            setErrorMessage('Please select a different slot to reschedule.');
            return;
        }
        if (isSlotTaken(slot)) {
            setErrorMessage('That slot was just booked. Please pick another time.');
            return;
        }
        if (isSlotBlocked(slot)) {
            setErrorMessage('This slot is not available. Please pick another time.');
            return;
        }
        const result = await onSave(date, slot, reason);
        if (result) {
            setErrorMessage(result);
        }
    };

    return (
        <div className="modal-bg">
            <div className="modal">
                <h3>{title}</h3>
                <p className="muted">{freshDoctor.name} ({freshDoctor.specialization})</p>
                <div style={{ backgroundColor: '#dcfce7', color: '#166534', padding: '0.25rem 0.5rem', borderRadius: '4px', fontSize: '0.8rem', fontWeight: '500', display: 'inline-block', marginTop: '0.5rem' }}>
                    Fee: ₹{freshDoctor.fee}
                </div>
                {errorMessage && (
                    <div style={{ backgroundColor: '#fee2e2', color: '#dc2626', padding: '0.5rem', borderRadius: '4px', fontSize: '0.875rem', marginTop: '0.75rem' }}>
                        {errorMessage}
                    </div>
                )}
                <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label>Pick Date</label>
                    <input type="date" min={today} value={date} onChange={(e) => { setDate(e.target.value); setErrorMessage(''); }} />
                    <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.25rem' }}>Available: {getWorkingDays()}</p>
                </div>
                <label>Available Time Slots</label>
                {loadingSlots ? (
                    <p style={{ color: '#64748b', fontSize: '0.9rem', marginTop: '0.5rem' }}>Loading slots...</p>
                ) : allSlots.length === 0 ? (
                    <p style={{ color: '#dc2626', fontSize: '0.9rem', marginTop: '0.5rem' }}>{getBlockReason()}</p>
                ) : (
                    <div className="slots">
                        {allSlots.map((s) => {
                            const [h, m] = to24(s);
                            const slotStart = fmt(h, m);
                            const taken = takenSlots.includes(slotStart);
                            const blocked = blockedSlots.includes(slotStart);
                            const past = isPastSlot(s);
                            const disabled = taken || blocked || past;
                            return (
                                <button
                                    key={s}
                                    type="button"
                                    className={`slot ${slot === s ? 'selected' : ''}`}
                                    onClick={() => !disabled && setSlot(s)}
                                    disabled={disabled}
                                    style={{
                                        opacity: disabled ? 0.5 : 1,
                                        cursor: disabled ? 'not-allowed' : 'pointer',
                                        backgroundColor: disabled ? '#e5e7eb' : undefined
                                    }}
                                >
                                    {s}
                                    {disabled && <span style={{ fontSize: '0.7rem', display: 'block', marginTop: '2px' }}>Not available</span>}
                                </button>
                            );
                        })}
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
