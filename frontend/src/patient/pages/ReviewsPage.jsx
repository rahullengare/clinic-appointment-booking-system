import { Link, useNavigate, useParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Star } from 'lucide-react'
import { findDoctor, getReviews, getAverageRating, fetchDoctors } from '../../services/store'

export function ReviewsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);

    useEffect(() => {
        const loadDoctor = async () => {
            setLoading(true);
            setError('');
            
            // First try local find (for browser mode)
            const localDoctor = findDoctor(id);
            if (localDoctor) {
                setDoctor(localDoctor);
                setReviews(getReviews(localDoctor.id));
                setAvgRating(getAverageRating(localDoctor.id));
                setLoading(false);
                return;
            }

            // If not found locally and in API mode, try fetching from backend
            const USE_API = import.meta.env.VITE_USE_API === 'true';
            if (USE_API) {
                try {
                    const result = await fetchDoctors();
                    if (result.ok) {
                        const backendDoctor = result.doctors.find(d => String(d.id) === String(id));
                        if (backendDoctor) {
                            setDoctor(backendDoctor);
                            setReviews(getReviews(backendDoctor.id));
                            setAvgRating(getAverageRating(backendDoctor.id));
                        } else {
                            // Doctor not found in backend - show no reviews instead of error
                            setDoctor({ name: 'Doctor', specialization: '—' });
                            setReviews([]);
                            setAvgRating(0);
                        }
                    } else {
                        setError(result.error || 'Failed to load doctors');
                    }
                } catch (err) {
                    setError('Cannot reach the server. Is the backend running?');
                }
            } else {
                // Browser mode but doctor not found - show no reviews
                setDoctor({ name: 'Doctor', specialization: '—' });
                setReviews([]);
                setAvgRating(0);
            }
            setLoading(false);
        };

        loadDoctor();
    }, [id]);

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const [year, month, day] = dateStr.split('-');
        return `${day}-${month}-${year}`;
    };

    if (loading) {
        return (
            <div className="mc-page-wrapper">
                <p>Loading...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mc-page-wrapper">
                <p style={{ color: '#dc2626' }}>{error}</p>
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
