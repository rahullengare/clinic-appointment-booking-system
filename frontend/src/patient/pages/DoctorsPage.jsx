import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { getApprovedDoctors, activeBooking } from '../../services/store'
import { useToast } from '../../shared/components/ToastProvider'
import { SPECS } from '../../shared/constants'
import { SlotModal } from '../components/SlotModal'

export function DoctorsPage({ user, onBook, existingAppointments = [] }) {
    const { showToast } = useToast()
    const [search, setSearch] = useState('')
    const [spec, setSpec] = useState('')
    const [selectedDoc, setSelectedDoc] = useState(null)
    const [doctors, setDoctors] = useState(getApprovedDoctors())
    const navigate = useNavigate()

    useEffect(() => {
        setDoctors(getApprovedDoctors())
    }, [])

    const filtered = doctors.filter((d) =>
        d.name.toLowerCase().includes(search.toLowerCase()) && (spec === '' || d.specialization === spec)
    )

    const openModal = (doc) => {
        if (!user || user.role !== 'patient') {
            showToast('Please login as a patient to book a slot.', 'warning')
            return navigate('/login')
        }
        setSelectedDoc(doc)
    }

    return (
        <div className="mc-page-wrapper">
            {user && (() => {
                const a = activeBooking(user.email)
                if (!a) return null
                const [year, month, day] = a.date.split('-')
                const [h, m] = a.slotStart.split(':')
                const period = h >= 12 ? 'PM' : 'AM'
                const hour = h % 12 || 12
                const timeStr = `${hour}:${String(m).padStart(2, '0')} ${period}`
                const dateStr = `${day}-${month}-${year}`
                return (
                    <div className="card" role="status" style={{ borderLeft: '4px solid #2563eb', marginBottom: '1rem' }}>
                        You have an appointment on <b>{dateStr}</b> at <b>{timeStr}</b>. You can book another one 90 minutes after this appointment.
                    </div>
                )
            })()}

            <h2 style={{ marginBottom: '1rem' }}>Find Doctors & Book Slot</h2>

            <div className="filters">
                <input
                    placeholder="Search by doctor name..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select value={spec} onChange={(e) => setSpec(e.target.value)}>
                    <option value="">All Specializations</option>
                    {SPECS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
            </div>

            <div className="grid">
                {filtered.map((doc) => {
                    const hasAvailability = doc.weeklyAvailability && doc.weeklyAvailability.length > 0
                    const reviewsPath = user?.role === 'patient'
                        ? `/patient/doctors/${doc.id}/reviews`
                        : `/doctors/${doc.id}/reviews`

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
                                    <button
                                        type="button"
                                        className="btn btn-full"
                                        style={{ backgroundColor: '#14b8a6', flex: 1 }}
                                        onClick={() => openModal(doc)}
                                    >
                                        Book Appointment
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn btn-full"
                                        disabled
                                        style={{ backgroundColor: '#e5e7eb', color: '#9ca3af', cursor: 'not-allowed', flex: 1 }}
                                    >
                                        Not accepting bookings
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="btn"
                                    style={{ backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}
                                    onClick={() => navigate(reviewsPath)}
                                >
                                    Reviews
                                </button>
                            </div>
                        </div>
                    )
                })}
            </div>

            {selectedDoc && (
                <SlotModal
                    title="Book Appointment"
                    doctor={selectedDoc}
                    existingAppointments={existingAppointments}
                    onClose={() => setSelectedDoc(null)}
                    onSave={(date, slot, reason) => {
                        const err = onBook(selectedDoc, date, slot, reason)
                        if (err) return
                        setSelectedDoc(null)
                        navigate('/patient/appointments')
                    }}
                />
            )}
        </div>
    )
}