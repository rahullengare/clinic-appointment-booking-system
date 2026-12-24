import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Calendar, Search, User, LogOut, Stethoscope } from 'lucide-react'
import { useUser } from '../shared/context/UserContext'
import '../styles/app.css'

export default function PatientLayout({ appts, book, reschedule, cancel }) {
    const { user, login, logout } = useUser()
    const navigate = useNavigate()

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    return (
        <div className="mc-app mc-role-shell">
            <aside className="mc-role-sidebar" aria-label="Patient navigation">
                <div className="mc-role-brand">
                    <span className="mc-role-brand-icon" aria-hidden="true">
                        <Stethoscope size={19} />
                    </span>
                    <span className="mc-role-brand-text">MediCare+</span>
                </div>

                <nav className="mc-role-nav">
                    <NavLink
                        to="/patient/appointments"
                        className={({ isActive }) => (isActive ? 'mc-role-link is-active' : 'mc-role-link')}
                    >
                        <Calendar size={18} />
                        <span>Appointments</span>
                    </NavLink>
                    <NavLink
                        to="/patient/doctors"
                        className={({ isActive }) => (isActive ? 'mc-role-link is-active' : 'mc-role-link')}
                    >
                        <Search size={18} />
                        <span>Find Doctors</span>
                    </NavLink>
                </nav>

                <div className="mc-role-footer">
                    <div className="mc-role-user-card">
                        <div className="mc-role-avatar" aria-hidden="true">
                            <User size={18} />
                        </div>
                        <div className="mc-role-user-meta">
                            <div className="mc-role-user-name">{user?.name || 'Patient'}</div>
                            <div className="mc-role-user-role">Patient</div>
                        </div>
                    </div>

                    <button type="button" className="mc-role-logout" onClick={handleLogout}>
                        <LogOut size={17} />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <main className="mc-role-main">
                <Outlet context={{ login, user, appts, book, reschedule, cancel }} />
            </main>
        </div>
    )
}