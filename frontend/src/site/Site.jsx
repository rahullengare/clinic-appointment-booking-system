import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { applyAsDoctor, addEnquiry } from '../store'
import './site.css'

const STEPS = [
  ['Register', 'Patients sign up. Doctors apply through Book our Hospital.'],
  ['Doctors get approved', 'An admin reviews each application. Approved doctors log in and add weekly slots.'],
  ['Search', 'Patients filter approved doctors by name or specialization.'],
  ['Book', 'Pick a date and time. A slot that is taken cannot be booked twice.'],
  ['Visit', 'Reschedule or cancel from My Appointments. Doctors confirm and complete visits.'],
]
const ROLES = [
  ['Patients', 'Search doctors, book, reschedule and cancel, and see every visit in one place.'],
  ['Doctors', 'Manage profile, fee and weekly availability, and confirm or complete appointments.'],
  ['Admins', 'Approve doctors and hospital applications, and watch appointment statistics.'],
]

export function Home() {
  return (
    <>
      <section className="ms-hero">
        <h1>Book a doctor in a few taps.</h1>
        <p>MediCare+ connects patients with approved doctors and clinics. See real slots, book instantly, and never double-book.</p>
        <div className="ms-row">
          <Link className="ms-btn" to="/doctors">Book appointment</Link>
          <Link className="ms-btn ms-ghost" to="/register">Sign up</Link>
        </div>
      </section>
      <h2 className="ms-h">How it works</h2>
      <ol className="ms-steps">{STEPS.map(([t, d], i) => <li key={t}><b>{i + 1}</b><div><h3>{t}</h3><p>{d}</p></div></li>)}</ol>
      <h2 className="ms-h">Who uses it</h2>
      <div className="ms-grid3">{ROLES.map(([t, d]) => <div className="ms-card" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
    </>
  )
}

export function About() {
  return (
    <div className="ms-prose">
      <h1>About MediCare+</h1>
      <p>MediCare+ is a clinic appointment booking platform. Patients and doctors register on the web app, doctors manage their profile and slots, and patients search and book appointments.</p>
      <p>Phone calls and paper registers lead to double bookings, forgotten visits and long queues. MediCare+ replaces them with one booking flow and one schedule per doctor.</p>
      <h2>What is inside</h2>
      <ul>
        <li>Three roles: patient, doctor and admin, each with its own screens.</li>
        <li>Doctor profiles with specialization, experience, fee and weekly availability.</li>
        <li>Double-booking protection for every doctor, date and time.</li>
        <li>Admin approval before a doctor appears in search.</li>
        <li>A hospital onboarding flow: Overview, Plans, Apply.</li>
      </ul>
      <h2>Built with</h2>
      <p>React and Vite on Vercel, Node and Express on Render, and MongoDB Atlas. Built by Team 5 for the Weintern Minor Project, December 2026.</p>
    </div>
  )
}

const PLANS = [
  { id: 'Basic', price: '999', tag: 'For getting started', f: ['Up to 10 patients/day', 'Basic scheduling', 'Digital prescriptions', 'Email support'] },
  { id: 'Professional', price: '2,499', tag: 'For growing practices', pop: true, f: ['Up to 30 patients/day', 'Advanced scheduling', 'Digital prescriptions', 'Priority support', 'Analytics dashboard', 'Custom branding'] },
  { id: 'Enterprise', price: '4,999', tag: 'For established hospitals', f: ['Unlimited patients', 'Multi-doctor support', 'All features included', '24/7 phone support', 'Dedicated account manager', 'API access'] },
]
const WHY = [
  ['Reach more patients', 'Be found by patients searching for your specialty.'],
  ['Flexible schedule', 'Set your own availability and manage appointments on your terms.'],
  ['Build your reputation', 'Collect reviews and ratings to earn trust.'],
  ['Digital prescriptions', 'Issue digital prescriptions with QR verification.'],
]
const RULES = ['Valid medical degree (MBBS, BDS, BAMS, BHMS or equivalent)', 'Current registration with the National Medical Commission (NMC) or a State Medical Council', 'Minimum 1 year of clinical experience', 'Professional liability insurance (recommended)', 'Clean professional record with no disciplinary actions']
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const DEFAULT_SPECS = [
  'Cardiologist',
  'Cosmetic Surgeon',
  'Dermatologist',
  'ENT Specialist',
  'General Physician',
  'Gynecologist',
  'Neurologist',
  'Ophthalmologist',
  'Orthopedic Surgeon',
  'Pediatrician',
  'Psychiatrist',
  'Pulmonologist',
];

const empty = {
  drName: '',
  mobileNumber: '',
  email: '',
  homeAddress: '',
  regNoNmc: '',
  specialization: '',
  experience: '',
  consultationFee: '',
  hospitalName: '',
  hospitalRegNoCea: '',
  receptionContact: '',
  password: '',
  confirmPassword: '',
};

export function BookHospital() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'apply' ? 'Apply' : 'Overview');
  const [plan, setPlan] = useState('Basic');
  const [agree, setAgree] = useState(false);
  const [f, setF] = useState(empty);
  const [done, setDone] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Dynamic Specialization List (LocalStorage + MongoDB)
  const [specs, setSpecs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('mc_specializations')) || [];
      return Array.from(new Set([...DEFAULT_SPECS, ...saved])).sort();
    } catch {
      return DEFAULT_SPECS;
    }
  });
  const [showSpecList, setShowSpecList] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/auth/specializations`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setSpecs((prev) => {
            const merged = Array.from(new Set([...prev, ...data])).sort();
            localStorage.setItem('mc_specializations', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => { });
  }, []);

  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: '' });
  };

  const pick = (id) => {
    setPlan(id);
    setTab('Apply');
  };

  // Type kiye hue letter ke hisab se filter (e.g. 'C' type karne par 'C' wali list)
  const typedSpec = f.specialization.trim();
  const filteredSpecs = specs.filter((s) =>
    s.toLowerCase().startsWith(typedSpec.toLowerCase())
  );
  const exactSpecExists = specs.some(
    (s) => s.toLowerCase() === typedSpec.toLowerCase()
  );

  const selectSpec = (value) => {
    setF({ ...f, specialization: value });
    setShowSpecList(false);
    if (errors.specialization) setErrors({ ...errors, specialization: '' });
  };

  const validate = () => {
    const newErrors = {};
    if (!f.drName.trim()) newErrors.drName = 'Dr. Name is required';
    if (!f.mobileNumber.trim()) newErrors.mobileNumber = 'Mobile Number is required';
    if (!f.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) newErrors.email = 'Invalid email format';
    if (!f.homeAddress.trim()) newErrors.homeAddress = 'Home Address is required';
    if (!f.regNoNmc.trim()) newErrors.regNoNmc = 'Reg. No/ NMC is required';
    if (!f.specialization.trim()) newErrors.specialization = 'Specialization is required';
    if (!f.experience.trim()) newErrors.experience = 'Experience (Y/M) is required';
    if (!f.consultationFee.toString().trim()) newErrors.consultationFee = 'Consultation fee is required';
    else if (isNaN(f.consultationFee) || Number(f.consultationFee) < 0) newErrors.consultationFee = 'Must be a valid amount';
    if (!f.hospitalName.trim()) newErrors.hospitalName = 'Hospital Name is required';
    if (!f.hospitalRegNoCea.trim()) newErrors.hospitalRegNoCea = 'Hospital Reg. No./CEA is required';
    if (!f.receptionContact.trim()) newErrors.receptionContact = 'Reception Contact is required';
    if (!f.password.trim()) newErrors.password = 'Set Password is required';
    else if (f.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (f.password !== f.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!validate()) return;

    setSubmitting(true);
    const cleanSpec = f.specialization.trim();
    const r = await applyAsDoctor({ ...f, specialization: cleanSpec, plan });
    setSubmitting(false);

    if (r?.error) {
      setErr(r.error);
      return;
    }

    // Nayi specialization ko list aur localStorage me save karna taaki next doctor ko dikhe
    if (cleanSpec && !exactSpecExists) {
      const updated = [...specs, cleanSpec].sort();
      setSpecs(updated);
      localStorage.setItem('mc_specializations', JSON.stringify(updated));
    }

    setSubmittedEmail(f.email);
    setDone(true);
    setF(empty);
  };

  const errStyle = { color: '#b91c1c', fontSize: '0.82rem', marginTop: '4px', display: 'block' };

  return (
    <>
      <div className="ms-tabs" role="tablist">
        {['Overview', 'Plans', 'Apply'].map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <>
          <h2 className="ms-h ms-c">Why join MediCare+?</h2>
          <div className="ms-grid4">
            {WHY.map(([t, d]) => (
              <div className="ms-card" key={t}>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
          <div className="ms-card ms-narrow">
            <h3>Eligibility requirements</h3>
            <ul className="ms-check">
              {RULES.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <div className="ms-c">
            <button className="ms-btn" onClick={() => setTab('Plans')}>
              View pricing plans
            </button>
          </div>
        </>
      )}

      {tab === 'Plans' && (
        <>
          <h2 className="ms-h ms-c">Choose your plan</h2>
          <p className="ms-c ms-muted">Doctors and multi-specialty hospitals can both apply. Prices are indicative.</p>
          <div className="ms-grid3">
            {PLANS.map((p) => (
              <div key={p.id} className={`ms-card ms-plan ${plan === p.id ? 'sel' : ''} ${p.pop ? 'pop' : ''}`}>
                {p.pop && <span className="ms-pill">Most popular</span>}
                <h3>{p.id}</h3>
                <div className="ms-price">
                  ₹{p.price}
                  <small>/month</small>
                </div>
                <ul className="ms-check">
                  {p.f.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <button className={`ms-btn ${plan === p.id ? '' : 'ms-ghost'}`} onClick={() => pick(p.id)}>
                  Select {p.id}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'Apply' &&
        (done ? (
          <div
            className="ms-card ms-narrow ms-c"
            style={{
              backgroundColor: '#dcfce7',
              borderColor: '#16a34a',
              borderWidth: '2px',
              padding: '24px',
            }}
          >
            <h3 style={{ color: '#15803d', marginBottom: '8px' }}>Application Submitted Successfully!</h3>
            <p style={{ color: '#14532d', fontWeight: 500, lineHeight: '1.6' }}>
              Your application has been submitted to <strong>MediCare+</strong>. It is now <strong>under review</strong>
              —once verification is complete, you will receive the confirmation mail at <strong>{submittedEmail}</strong>.
            </p>
            <div style={{ marginTop: '16px' }}>
              <Link to="/login" className="ms-btn">
                Back to Login
              </Link>
            </div>
          </div>
        ) : (
          <form className="ms-card ms-narrow" noValidate onSubmit={submit}>
            <h3>Apply: {plan} plan</h3>
            <p className="ms-muted">
              Review the terms, then fill in your details.{' '}
              <button type="button" className="ms-link" onClick={() => setTab('Plans')}>
                Change plan
              </button>
            </p>
            <div className="ms-terms">
              <b>1. Professional standards</b>
              <p>You agree to keep the highest standards of patient care and valid medical registration.</p>
            </div>
            <label className="ms-ck">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree to the terms
            </label>

            {agree && (
              <>
                {/* 1. Dr. Name */}
                <label>
                  Dr. Name
                  <input value={f.drName} onChange={set('drName')} placeholder="Dr. Rahul Shahaji Lengare" />
                  {errors.drName && <span style={errStyle}>{errors.drName}</span>}
                </label>

                {/* 2. Mobile Number */}
                <label>
                  Mobile Number
                  <input type="tel" value={f.mobileNumber} onChange={set('mobileNumber')} placeholder="08668503391" />
                  {errors.mobileNumber && <span style={errStyle}>{errors.mobileNumber}</span>}
                </label>

                {/* 3. Email */}
                <label>
                  Email
                  <input type="email" value={f.email} onChange={set('email')} placeholder="doctor@gmail.com" />
                  {errors.email && <span style={errStyle}>{errors.email}</span>}
                </label>

                {/* 4. Home Address */}
                <label>
                  Home Address
                  <input value={f.homeAddress} onChange={set('homeAddress')} placeholder="Street, City, State" />
                  {errors.homeAddress && <span style={errStyle}>{errors.homeAddress}</span>}
                </label>

                {/* 5. Reg. No/ NMC */}
                <label>
                  Reg. No/ NMC
                  <input value={f.regNoNmc} onChange={set('regNoNmc')} placeholder="NMC / State Medical Council Reg. No." />
                  {errors.regNoNmc && <span style={errStyle}>{errors.regNoNmc}</span>}
                </label>

                {/* 6. Specialization (Text Box + Auto-Suggest + Auto-Save) */}
                <div style={{ position: 'relative' }}>
                  <label>
                    Specialization
                    <input
                      type="text"
                      autoComplete="off"
                      value={f.specialization}
                      placeholder="Type specialization (e.g. Cardiologist)"
                      onFocus={() => setShowSpecList(true)}
                      onChange={(e) => {
                        set('specialization')(e);
                        setShowSpecList(true);
                      }}
                      onBlur={() => setTimeout(() => setShowSpecList(false), 180)}
                    />
                    {errors.specialization && <span style={errStyle}>{errors.specialization}</span>}
                  </label>

                  {showSpecList && typedSpec !== '' && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        zIndex: 50,
                        maxHeight: '180px',
                        overflowY: 'auto',
                      }}
                    >
                      {filteredSpecs.map((spec) => (
                        <div
                          key={spec}
                          onMouseDown={() => selectSpec(spec)}
                          style={{
                            padding: '9px 12px',
                            cursor: 'pointer',
                            borderBottom: '1px solid #f1f5f9',
                            fontSize: '0.92rem',
                          }}
                        >
                          {spec}
                        </div>
                      ))}

                      {!exactSpecExists && (
                        <div
                          onMouseDown={() => selectSpec(typedSpec)}
                          style={{
                            padding: '9px 12px',
                            cursor: 'pointer',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            fontWeight: 600,
                            fontSize: '0.9rem',
                          }}
                        >
                          + Add "{typedSpec}" (Auto-save for future doctors)
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 7. Experience (Y/M) */}
                <label>
                  Experience (Y/M)
                  <input value={f.experience} onChange={set('experience')} placeholder="e.g. 5 Years 6 Months" />
                  {errors.experience && <span style={errStyle}>{errors.experience}</span>}
                </label>

                {/* 8. Consultation fee (₹) */}
                <label>
                  Consultation fee (₹)
                  <input type="number" min="0" value={f.consultationFee} onChange={set('consultationFee')} placeholder="500" />
                  {errors.consultationFee && <span style={errStyle}>{errors.consultationFee}</span>}
                </label>

                {/* 9. Hospital Name */}
                <label>
                  Hospital Name
                  <input value={f.hospitalName} onChange={set('hospitalName')} placeholder="Hospital / Clinic Name" />
                  {errors.hospitalName && <span style={errStyle}>{errors.hospitalName}</span>}
                </label>

                {/* 10. Hospital Reg. No./CEA */}
                <label>
                  Hospital Reg. No./CEA
                  <input value={f.hospitalRegNoCea} onChange={set('hospitalRegNoCea')} placeholder="CEA / Hospital Reg. No." />
                  {errors.hospitalRegNoCea && <span style={errStyle}>{errors.hospitalRegNoCea}</span>}
                </label>

                {/* 11. Reception Contact */}
                <label>
                  Reception Contact
                  <input type="tel" value={f.receptionContact} onChange={set('receptionContact')} placeholder="+918668503391" />
                  {errors.receptionContact && <span style={errStyle}>{errors.receptionContact}</span>}
                </label>

                {/* 12. Set Password */}
                <label>
                  Set Password
                  <input type="password" value={f.password} onChange={set('password')} placeholder="Enter password" />
                  {errors.password && <span style={errStyle}>{errors.password}</span>}
                </label>

                {/* 13. Confirm Password */}
                <label>
                  Confirm Password
                  <input type="password" value={f.confirmPassword} onChange={set('confirmPassword')} placeholder="Confirm password" />
                  {errors.confirmPassword && <span style={errStyle}>{errors.confirmPassword}</span>}
                </label>

                {err && (
                  <p role="alert" style={{ color: '#b91c1c', fontWeight: 500 }}>
                    {err}
                  </p>
                )}
              </>
            )}

            <button className="ms-btn" disabled={!agree || submitting}>
              {submitting ? 'Submitting Application...' : 'Submit Application'}
            </button>
          </form>
        ))}
    </>
  );
}