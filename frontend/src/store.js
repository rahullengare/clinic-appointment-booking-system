const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function applyAsDoctor(f) {
  // Backend API par application bhejna (DB save + Specialization auto-save + Auto-Email)
  try {
    const res = await fetch(`${API_BASE}/api/auth/doctor-apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.message || 'Application submission failed.' };
    }
  } catch (err) {
    console.warn('Backend unreachable, saving locally:', err.message);
  }

  // LocalStorage fallback (taaki Admin dashboard me turant dikhe)
  const users = JSON.parse(localStorage.getItem('mc_users') || '[]');
  const emailLower = (f.email || '').trim().toLowerCase();
  if (users.some((u) => (u.email || '').toLowerCase() === emailLower)) {
    return { error: 'This email is already registered. Use a different email.' };
  }

  const userId = Date.now();
  const rawName = (f.drName || f.name || '').trim();
  const formattedName = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;
  const spec = (f.specialization || '').trim();

  localStorage.setItem(
    'mc_users',
    JSON.stringify([
      ...users,
      {
        id: userId,
        name: formattedName,
        email: emailLower,
        phone: f.mobileNumber,
        password: f.password,
        role: 'doctor',
      },
    ])
  );

  const docs = JSON.parse(localStorage.getItem('mc_doctors') || '[]');
  localStorage.setItem(
    'mc_doctors',
    JSON.stringify([
      ...docs,
      {
        id: Date.now() + 1,
        userId,
        name: formattedName,
        phone: f.mobileNumber,
        email: emailLower,
        homeAddress: f.homeAddress,
        license: f.regNoNmc,
        specialization: spec,
        experience: f.experience,
        experienceYears: parseInt(f.experience, 10) || 0,
        fee: Number(f.consultationFee) || 0,
        hospital: f.hospitalName,
        hospitalRegNo: f.hospitalRegNoCea,
        receptionPhone: f.receptionContact,
        city: f.homeAddress,
        plan: f.plan || 'Basic',
        approval: 'Pending',
      },
    ])
  );

  return { ok: true };
}