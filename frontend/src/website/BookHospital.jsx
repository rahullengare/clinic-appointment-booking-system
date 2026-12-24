import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Users, Clock, Star, FileText } from 'lucide-react'
import { applyAsDoctor } from '../services/store'
import { SPECS } from '../shared/constants'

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
const WHY_ICONS = [Users, Clock, Star, FileText]
const RULES = ['Valid medical degree (MBBS, BDS, BAMS, BHMS or equivalent)', 'Current registration with the National Medical Commission (NMC) or a State Medical Council', 'Minimum 1 year of clinical experience', 'Professional liability insurance (recommended)', 'Clean professional record with no disciplinary actions']
const empty = { type: 'Individual doctor', name: '', org: '', email: '', phone: '', city: '', regNo: '', specialization: SPECS[0], experienceYears: '', fee: '', password: '', receptionPhone: '' }

export function BookHospital() {
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(searchParams.get('tab') === 'apply' ? 'Apply' : 'Overview')
  const [plan, setPlan] = useState('Basic')
  const [agree, setAgree] = useState(false)
  const [f, setF] = useState(empty)
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errors[k]) setErrors({ ...errors, [k]: '' }) }
  const pick = (id) => { setPlan(id); setTab('Apply') }
  const [err, setErr] = useState('')
  
  const validate = () => {
    const newErrors = {}
    if (!f.name.trim()) newErrors.name = 'Name is required'
    if (!f.org.trim()) newErrors.org = 'Hospital/clinic name is required'
    if (!f.email.trim()) newErrors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) newErrors.email = 'Invalid email format'
    if (!f.phone.trim()) newErrors.phone = 'Phone is required'
    if (!f.city.trim()) newErrors.city = 'City is required'
    if (!f.regNo.trim()) newErrors.regNo = 'Registration number is required'
    if (!f.experienceYears.trim()) newErrors.experienceYears = 'Experience is required'
    else if (isNaN(f.experienceYears) || Number(f.experienceYears) < 0) newErrors.experienceYears = 'Must be a valid number'
    if (!f.fee.trim()) newErrors.fee = 'Fee is required'
    else if (isNaN(f.fee) || Number(f.fee) < 0) newErrors.fee = 'Must be a valid number'
    if (!f.password.trim()) newErrors.password = 'Password is required'
    else if (f.password.length < 6) newErrors.password = 'Password must be at least 6 characters'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }
  
  const submit = async (e) => { e.preventDefault(); if (!validate()) return; setLoading(true); setErr(''); try { const r = await applyAsDoctor({ ...f, plan }); if (!r.ok) return setErr(r.error); setDone(true) } catch (err) { setErr('Cannot reach the server. Is the backend running?') } finally { setLoading(false) } }

  return (
    <>
      <div className="ms-tabs" role="tablist">
        {['Overview', 'Plans', 'Apply'].map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab === 'Overview' && (
        <>
          <h2 className="ms-h ms-c">Why join MediCare+?</h2>
          <div className="ms-grid4">{WHY.map(([t, d], i) => { const I = WHY_ICONS[i]; return <div className="ms-card ms-feat" key={t}><span className="ms-ico"><I size={22} /></span><h3>{t}</h3><p>{d}</p></div> })}</div>
          <div className="ms-two ms-top">
            <div className="ms-card"><h3>Eligibility requirements</h3><ul className="ms-check">{RULES.map((r) => <li key={r}>{r}</li>)}</ul></div>
            <div className="ms-card"><h3>How applying works</h3>
              <ol className="ms-mini"><li><b>1</b>Choose a plan that fits your practice.</li><li><b>2</b>Accept the terms and submit your details.</li><li><b>3</b>An admin reviews it. Once approved, you log in and add your slots.</li></ol>
              <button className="ms-btn" onClick={() => setTab('Plans')}>View pricing plans</button></div>
          </div>
        </>
      )}
      {tab === 'Plans' && (
        <>
          <h2 className="ms-h ms-c">Choose your plan</h2>
          <p className="ms-c ms-muted">Doctors and multi-specialty hospitals can both apply. Prices are per month.</p>
          <div className="ms-grid3">{PLANS.map((p) => (
            <div key={p.id} className={`ms-card ms-plan ${plan === p.id ? 'sel' : ''} ${p.pop ? 'pop' : ''}`}>
              {p.pop && <span className="ms-pill">Most popular</span>}
              <h3>{p.id}</h3><p className="ms-muted">{p.tag}</p>
              <div className="ms-price">₹{p.price}<small>/month</small></div>
              <ul className="ms-check">{p.f.map((x) => <li key={x}>{x}</li>)}</ul>
              <button className={`ms-btn ${plan === p.id ? '' : 'ms-ghost'}`} onClick={() => pick(p.id)}>{plan === p.id ? 'Selected: continue' : `Choose ${p.id}`}</button>
            </div>))}</div>
        </>
      )}
      {tab === 'Apply' && (done ? (
        <div className="ms-card ms-narrow ms-c" style={{ backgroundColor: '#eff6ff', borderColor: '#93c5fd' }}><h3 style={{ color: '#1e3a8a' }}>Application sent</h3>
          <p style={{ color: '#1d4ed8' }}>You can log in once the admin approves it.</p>
          <Link to="/login" className="ms-btn">Back to Login</Link></div>
      ) : (
        <div className="ms-apply"><form className="ms-card" noValidate onSubmit={submit}>
          <h3>Apply: {plan} plan</h3>
          <p className="ms-muted">Review the terms, then fill in your details. <button type="button" className="ms-link" onClick={() => setTab('Plans')}>Change plan</button></p>
          <div className="ms-terms"><b>1. Professional standards</b><p>You agree to keep the highest standards of medical professionalism and to give accurate information about your qualifications, experience and registration.</p><b>2. Patient care</b><p>You commit to providing quality care to all patients without discrimination.</p></div>
          <label className="ms-ck"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I have read and agree to the Terms and Conditions, and all information I provide is accurate.</label>
          {agree && <div className="ms-fgrid">
            <label>Applying as<select value={f.type} onChange={set('type')}><option>Individual doctor</option><option>Multi-specialty hospital</option></select></label>
            <label>Your name<input value={f.name} onChange={set('name')} />{errors.name && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.name}</span>}</label>
            <label>Hospital / clinic name<input value={f.org} onChange={set('org')} />{errors.org && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.org}</span>}</label>
            <label>Reception phone<input type="tel" value={f.receptionPhone} onChange={set('receptionPhone')} placeholder="+91 98765 43210" /></label>
            <label>Email<input type="email" value={f.email} onChange={set('email')} />{errors.email && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.email}</span>}</label>
            <label>Phone<input type="tel" value={f.phone} onChange={set('phone')} />{errors.phone && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.phone}</span>}</label>
            <label>City<input value={f.city} onChange={set('city')} />{errors.city && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.city}</span>}</label>
            <label>NMC / State Medical Council registration no.<input value={f.regNo} onChange={set('regNo')} />{errors.regNo && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.regNo}</span>}</label>
            <label>Specialization<select value={f.specialization} onChange={set('specialization')}>{SPECS.map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Experience (years)<input type="number" min="0" value={f.experienceYears} onChange={set('experienceYears')} />{errors.experienceYears && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.experienceYears}</span>}</label>
            <label>Consultation fee (₹)<input type="number" min="0" value={f.fee} onChange={set('fee')} />{errors.fee && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.fee}</span>}</label>
            <label>Create a password for login<input type="password" value={f.password} onChange={set('password')} />{errors.password && <span style={{ color: '#dc2626', fontSize: '0.8rem' }}>{errors.password}</span>}</label>
            {err && <p role="alert" className="ms-full" style={{ color: '#b91c1c' }}>{err}</p>}
          </div>}
          <button className="ms-btn" disabled={!agree || loading}>{loading ? 'Submitting...' : 'Submit application'}</button>
        </form>
        <aside className="ms-card ms-aside"><span className="ms-pill">Your plan</span><h3>{plan}</h3>
          <div className="ms-price">₹{PLANS.find((x) => x.id === plan)?.price}<small>/month</small></div>
          <ul className="ms-check">{PLANS.find((x) => x.id === plan)?.f.map((x) => <li key={x}>{x}</li>)}</ul></aside></div>
      ))}
    </>
  )
}
