import { Link } from 'react-router-dom'
import { User, Stethoscope, ShieldCheck, CalendarCheck, Clock, Ban } from 'lucide-react'

const STEPS = [
  ['Register', 'Patients sign up. Doctors apply through For Doctors.'],
  ['Doctors get approved', 'An admin reviews each application before a doctor goes live.'],
  ['Search', 'Filter approved doctors by name or specialization.'],
  ['Book', 'Pick a date and time. A taken slot cannot be booked twice.'],
  ['Visit', 'Reschedule or cancel anytime. Doctors confirm and complete visits.'],
]
const ROLES = [
  [User, 'Patients', 'Search doctors, book, reschedule and cancel, and see every visit in one place.'],
  [Stethoscope, 'Doctors', 'Manage profile, fee and weekly availability, and confirm or complete appointments.'],
  [ShieldCheck, 'Admins', 'Approve doctors and hospital applications, and watch appointment statistics.'],
]
const STATS = [[CalendarCheck, '30 min', 'booking slots'], [Clock, '1h 30', 'one active booking per patient'], [Ban, '0', 'double bookings']]

export function Home() {
  return (
    <>
      <section className="ms-hero">
        <div>
          <span className="ms-eyebrow">Clinic appointment booking</span>
          <h1>Book a doctor in a few taps.</h1>
          <p>MediCare+ connects patients with approved doctors and clinics. See real slots, book instantly, and never double-book.</p>
          <div className="ms-row">
            <Link className="ms-btn" to="/doctors">Book appointment</Link>
            <Link className="ms-btn ms-ghost" to="/register">Sign up</Link>
          </div>
          <div className="ms-stats">{STATS.map(([I, n, l]) => <div key={l}><I size={18} /><b>{n}</b><span>{l}</span></div>)}</div>
        </div>
        <div className="ms-preview" aria-hidden="true">
          <div className="ms-pv-head"><span className="ms-avatar">RK</span><div><b>Dr. Rajesh Kumar</b><small>Cardiologist · ₹1,500</small></div><span className="ms-badge">Available</span></div>
          <p className="ms-pv-label">Pick a time</p>
          <div className="ms-slots">{['9:30 AM', '10:00 AM', '10:30 AM', '11:30 AM', '12:00 PM', '1:00 PM'].map((t, i) => <span key={t} className={i === 1 ? 'on' : i === 2 ? 'off' : ''}>{t}</span>)}</div>
          <div className="ms-pv-btn">Confirm appointment</div>
        </div>
      </section>

      <h2 className="ms-h">How it works</h2>
      <ol className="ms-steps">{STEPS.map(([t, d], i) => <li key={t}><b>{i + 1}</b><h3>{t}</h3><p>{d}</p></li>)}</ol>

      <h2 className="ms-h">Who uses it</h2>
      <div className="ms-grid3">{ROLES.map(([I, t, d]) => <div className="ms-card ms-feat" key={t}><span className="ms-ico"><I size={22} /></span><h3>{t}</h3><p>{d}</p></div>)}</div>

      <section className="ms-cta">
        <div><h2>Ready to skip the queue?</h2><p>Create a free patient account, or apply to list your clinic.</p></div>
        <div className="ms-row"><Link className="ms-btn ms-light" to="/register">Create account</Link><Link className="ms-btn ms-outline-w" to="/book-hospital">For doctors</Link></div>
      </section>
    </>
  )
}
