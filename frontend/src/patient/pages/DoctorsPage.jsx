<button
    className="btn"
    style={{ backgroundColor: '#dcfce7', color: '#166534', border: '1px solid #bbf7d0' }}
    onClick={() => navigate(user?.role === 'patient' ? `/patient/doctors/${doc.id}/reviews` : `/doctors/${doc.id}/reviews`)}
>
    Reviews
</button>