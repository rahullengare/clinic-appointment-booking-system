import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Phone, Loader2, Star } from 'lucide-react'
import { fetchDoctors, isHistory, startMs, getAverageRating } from '../../services/store'
import { useToast } from '../../shared/components/ToastProvider'
import { SlotModal } from '../components/SlotModal'

const EXP_OPTIONS = ['', '5', '10', '15']
const RATING_OPTIONS = ['', '4', '3.5', '3', '2']
const SORT_OPTIONS = [
    { value: 'name', label: 'Sort: Name (A-Z)' },
    { value: 'fee_asc', label: 'Sort: Fee: Low to High' },
    { value: 'fee_desc', label: 'Sort: Fee: High to Low' },
    { value: 'experience', label: 'Sort: Experience' },
    { value: 'rating', label: 'Sort: Rating' },
]

const weekdayOf = (dateStr) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long' });
};

export function DoctorsPage({ user, onBook, existingAppointments = [], patientAppointments = [] }) {
    const { showToast } = useToast()
    const [search, setSearch] = useState('')
    const [spec, setSpec] = useState('')
    const [date, setDate] = useState('')
    const [minExp, setMinExp] = useState('')
    const [maxFee, setMaxFee] = useState('')
    const [minRating, setMinRating] = useState('')
    const [sort, setSort] = useState('name')
    const [selectedDoc, setSelectedDoc] = useState(null)
    const [doctors, setDoctors] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const navigate = useNavigate()

    useEffect(() => {
        loadDoctors()
    }, [])

    const loadDoctors = async () => {
        setLoading(true)
        setError('')
        try {
            const result = await fetchDoctors()
            if (!result.ok) {
                setError(result.error || 'Failed to load doctors')
                setDoctors([])
            } else {
                setDoctors(result.doctors)
            }
        } catch (err) {
            setError('Cannot reach the server. Is the backend running?')
            setDoctors([])
        } finally {
            setLoading(false)
        }
    }

    // Average rating per doctor (reviews live in localStorage in both modes)
    const ratings = useMemo(() => {
        const map = {}
        doctors.forEach((d) => { map[d.id] = Number(getAverageRating(d.id)) || 0 })
        return map
    }, [doctors])

    // Derive specializations from loaded doctors so no real spec is hidden
    const specs = useMemo(() =>
        [...new Set(doctors.map((d) => d.specialization).filter(Boolean))].sort(),
        [doctors]
    )

    const hasFilters = search !== '' || spec !== '' || date !== '' || minExp !== '' || maxFee !== '' || minRating !== ''

    const clearFilters = () => {
        setSearch(''); setSpec(''); setDate(''); setMinExp(''); setMaxFee(''); setMinRating('')
    }

    const filtered = doctors.filter((d) => {
        const q = search.trim().toLowerCase()
        if (q) {
            const haystack = [d.name, d.hospitalName, d.specialization].filter(Boolean).join(' ').toLowerCase()
            if (!haystack.includes(q)) return false
        }
        if (spec !== '' && d.specialization !== spec) return false
        if (date !== '' && !(d.weeklyAvailability || []).some((a) => a.day === weekdayOf(date))) return false
        if (minExp !== '' && !(Number(d.experienceYears) >= Number(minExp))) return false
        if (maxFee !== '' && !(Number(d.fee) <= Number(maxFee))) return false
        if (minRating !== '' && !(ratings[d.id] >= Number(minRating))) return false
        return true
    })

    const sortedDoctors = [...filtered].sort((a, b) => {
        const byName = () => a.name.localeCompare(b.name)
        switch (sort) {
            case 'fee_asc': return (Number(a.fee) || 0) - (Number(b.fee) || 0) || byName()
            case 'fee_desc': return (Number(b.fee) || 0) - (Number(a.fee) || 0) || byName()
            case 'experience': return (Number(b.experienceYears) || 0) - (Number(a.experienceYears) || 0) || byName()
            case 'rating': return (ratings[b.id] || 0) - (ratings[a.id] || 0) || byName()
            case 'name':
            default: return byName()
        }
    })

    // Find active appointment using same logic as AppointmentsPage
    const sorted = [...patientAppointments].sort((a, b) => startMs(a) - startMs(b))
    const active = sorted.filter((a) => !isHistory(a))
    const activeAppt = active.length > 0 ? active[0] : null

    const openModal = (doc) => {
        if (!user || user.role !== 'patient') {
            showToast('Please login as a patient to book a slot.', 'warning')
            return navigate('/login')
        }
        setSelectedDoc(doc)
    }

    return (
        <div className="mc-page-wrapper">
            {loading && (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="animate-spin text-blue-600" size={32} />
                    <span className="ml-3 text-gray-600">Loading doctors...</span>
                </div>
            )}
            {error && (
                <div className="card" style={{ borderLeft: '4px solid #dc2626', marginBottom: '1rem' }}>
                    <p style={{ color: '#dc2626', margin: 0 }}>{error}</p>
                </div>
            )}
            {!loading && (
                <>
                {activeAppt && (() => {
                    const [year, month, day] = activeAppt.date.split('-')
                    const [h, m] = activeAppt.slotStart.split(':')
                    const period = h >= 12 ? 'PM' : 'AM'
                    const hour = h % 12 || 12
                    const timeStr = `${hour}:${String(m).padStart(2, '0')} ${period}`
                    const dateStr = `${day}-${month}-${year}`
                    return (
                        <div className="card" role="status" style={{ borderLeft: '4px solid #2563eb', marginBottom: '1rem' }}>
                            You have an appointment on <b>{dateStr}</b> at <b>{timeStr}</b>. You can book another one 90 minutes after this appointment.{' '}
                            <span onClick={() => navigate('/patient/appointments')} style={{ textDecoration: 'underline', cursor: 'pointer' }}>View appointments</span>
                        </div>
                    )
                })()}

                <h2 style={{ marginBottom: '1rem' }}>Find Doctors & Book Slot</h2>

                <div className="filters">
                    <input
                        placeholder="Search by doctor name, hospital or specialization..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="filter-grid">
                    <select value={spec} onChange={(e) => setSpec(e.target.value)}>
                        <option value="">All Specializations</option>
                        {specs.map((x) => <option key={x} value={x}>{x}</option>)}
                    </select>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} title="Available on date" />
                    <select value={minExp} onChange={(e) => setMinExp(e.target.value)}>
                        <option value="">Any experience</option>
                        {EXP_OPTIONS.filter(Boolean).map((y) => <option key={y} value={y}>{y}+ years</option>)}
                    </select>
                    <input type="number" min="0" placeholder="Max fee (₹)" value={maxFee} onChange={(e) => setMaxFee(e.target.value)} />
                    <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
                        <option value="">Any rating</option>
                        {RATING_OPTIONS.filter(Boolean).map((r) => <option key={r} value={r}>{r}+ stars</option>)}
                    </select>
                </div>
                <div className="filter-bar">
                    <span className="muted">{sortedDoctors.length} doctor{sortedDoctors.length === 1 ? '' : 's'} found</span>
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <button type="button" className="btn" style={{ backgroundColor: '#fee2e2', color: '#dc2626', border: '1px solid #fecaca' }} onClick={clearFilters} disabled={!hasFilters}>Clear filters</button>
                </div>
                {sortedDoctors.length === 0 && (
                    <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
                        <p style={{ margin: 0, fontWeight: '600' }}>No doctors found</p>
                        <p className="muted" style={{ margin: '0.25rem 0 0' }}>
                            {hasFilters ? 'Try adjusting or clearing your filters.' : 'No approved doctors are available right now.'}
                        </p>
                    </div>
                )}

                <div className="grid">
                    {sortedDoctors.map((doc) => {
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
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.8rem', color: '#b45309' }}>
                                        <Star size={14} fill={ratings[doc.id] > 0 ? '#F59E0B' : 'none'} color={ratings[doc.id] > 0 ? '#F59E0B' : '#cbd5e1'} />
                                        {ratings[doc.id] > 0 ? ratings[doc.id].toFixed(1) : 'No ratings'}
                                    </span>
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
                </>
            )}
            {selectedDoc && (
                <SlotModal
                    title="Book Appointment"
                    doctor={selectedDoc}
                    existingAppointments={existingAppointments}
                    onClose={() => setSelectedDoc(null)}
                    onSave={async (date, slot, reason) => {
                        const err = await onBook(selectedDoc, date, slot, reason)
                        if (err) return err
                        setSelectedDoc(null)
                        navigate('/patient/appointments')
                        return null
                    }}
                />
            )}
        </div>
    )
}
