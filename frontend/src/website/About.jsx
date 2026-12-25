import { Users, Stethoscope, Building2 } from 'lucide-react'

const HELPS = [
  [Users, 'Patients', 'Find an approved doctor, pick a free slot and manage visits in one place.'],
  [Stethoscope, 'Doctors', 'Set profile, fee and weekly availability, then confirm or complete appointments.'],
  [Building2, 'Clinics', 'Replace phone calls and paper registers with one booking flow and one schedule.'],
]

export function About() {
  return (
    <div className="ms-about">
      <section className="ms-about-hero">
        <h1 className="ms-title">About MediCare+</h1>
        <p className="ms-lead">MediCare+ is a clinic appointment booking platform. Patients and doctors register on the web app, doctors manage their profile and slots, and patients search and book appointments.</p>
        <p className="ms-body">Phone calls and paper registers lead to double bookings, forgotten visits and long queues. MediCare+ replaces them with one booking flow and one schedule per doctor.</p>
      </section>

      <h2 className="ms-h">How it helps</h2>
      <div className="ms-grid3 ms-about-cards">
        {HELPS.map(([I, t, d]) => (
          <div className="ms-card ms-feat" key={t}>
            <span className="ms-ico"><I size={22} /></span>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>

      <footer className="ms-band">Built by Team 5 for the Weintern Minor Project, December 2026.</footer>
    </div>
  )
}
