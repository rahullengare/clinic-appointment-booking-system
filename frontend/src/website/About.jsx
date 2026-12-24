import { Users, Stethoscope, CalendarCheck, ShieldCheck, BadgeCheck, Building2 } from 'lucide-react'

const FEATURES = [
  [Users, 'Three roles', 'Patient, doctor and admin, each with its own screens.'],
  [Stethoscope, 'Doctor profiles', 'Specialization, experience, fee and weekly availability.'],
  [CalendarCheck, 'No double booking', 'A slot can only be booked once for every doctor, date and time.'],
  [ShieldCheck, 'Admin approval', 'Doctors appear in search only after an admin approves them.'],
  [Building2, 'Hospital onboarding', 'Overview, Plans and Apply flow for doctors and clinics.'],
  [BadgeCheck, 'One active booking', 'Each patient keeps one active appointment at a time.'],
]
const STACK = ['React', 'Vite', 'Vercel', 'Node.js', 'Express', 'Render', 'MongoDB Atlas']

export function About() {
  return (
    <>
      <section className="ms-two ms-top">
        <div>
          <span className="ms-eyebrow">About</span>
          <h1 className="ms-title">About MediCare+</h1>
          <p className="ms-lead">MediCare+ is a clinic appointment booking platform. Patients and doctors register on the web app, doctors manage their profile and slots, and patients search and book appointments.</p>
          <p className="ms-body">Phone calls and paper registers lead to double bookings, forgotten visits and long queues. MediCare+ replaces them with one booking flow and one schedule per doctor.</p>
          <div className="ms-chips">{STACK.map((s) => <span key={s}>{s}</span>)}</div>
                  </div>
        <div className="ms-card ms-plain ms-facts">
          <h3>At a glance</h3>
          <div><b>3</b><span>user roles</span></div><div><b>30 min</b><span>appointment slots</span></div><div><b>1</b><span>approval step for doctors</span></div>
          <small className="ms-small">Built by Team 5 for the Weintern Minor Project, December 2026.</small>
        </div>
      </section>
      <h2 className="ms-h">What is inside</h2>
      <div className="ms-grid3">{FEATURES.map(([I, t, d]) => <div className="ms-card ms-feat ms-side" key={t}><span className="ms-ico"><I size={20} /></span><h3>{t}</h3><p>{d}</p></div>)}</div>
    </>
  )
}
