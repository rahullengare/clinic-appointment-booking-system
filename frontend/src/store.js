const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function applyAsDoctor(f) {
  const users = getUsers();
  if (dup(users, f.email)) return { error: 'This email is already registered. Use a different email.' };

  // Backend API par application bhejna (DB save + Auto-Email ke liye)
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
  const userId = Date.now();
  const rawName = (f.drName || f.name || '').trim();
  const formattedName = rawName.startsWith('Dr.') ? rawName : `Dr. ${rawName}`;
  const spec = (f.specialization || '').trim();

  const newUser = {
    id: userId,
    name: formattedName,
    email: f.email.trim().toLowerCase(),
    phone: f.mobileNumber,
    password: f.password,
    role: 'doctor',
  };
  write('mc_users', [...users, newUser]);

  const docs = read('mc_doctors', seedDoctors);
  const newDoc = {
    id: Date.now() + 1,
    userId,
    name: formattedName,
    phone: f.mobileNumber,
    email: f.email.trim().toLowerCase(),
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
  };
  write('mc_doctors', [...docs, newDoc]);

  return { ok: true };
}