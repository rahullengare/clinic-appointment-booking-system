import { Link, NavLink, Outlet } from 'react-router-dom'
import { useUser } from '../shared/context/UserContext'

import './website.css'

const HOME = { patient: '/patient/appointments', doctor: '/doctor/dashboard', admin: '/admin/dashboard' }

export default function SiteLayout({ appts, book, reschedule, cancel }) {
  const { user, login, logout } = useUser()
  return (
    <div className="mc-app ms-shell">
      <header className="ms-nav">
        <Link to="/" className="logo">MediCare+</Link>
        <nav>
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/about">About</NavLink>
          {!user && <NavLink to="/book-hospital">For Doctors</NavLink>}
          <NavLink to="/contact">Contact us</NavLink>
          <NavLink to={user?.role === 'patient' ? '/patient/doctors' : '/doctors'}>Find Doctors</NavLink>
          {user?.role === 'patient' && <NavLink to="/patient/appointments">My Appointments</NavLink>}
          {user && user.role !== 'patient' && <NavLink to={HOME[user.role]}>Dashboard</NavLink>}
          {user ? <button className="btn btn-outline" onClick={logout}>Logout ({user.name})</button> : <><NavLink to="/login">Login</NavLink><NavLink to="/register">Sign up</NavLink></>}
        </nav>
      </header>
      <main className="ms-main">
        <Outlet context={{ login, user, appts, book, reschedule, cancel }} />
      </main>
    </div>
  )
}