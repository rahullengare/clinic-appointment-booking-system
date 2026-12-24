import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { UserProvider, useUser } from './shared/context/UserContext'
import { useToast } from './shared/components/ToastProvider'
import { AuthPage } from './auth/AuthPage'
import PatientLayout from './patient/PatientLayout'
import { DoctorsPage } from './patient/pages/DoctorsPage'
import { AppointmentsPage } from './patient/pages/AppointmentsPage'
import { ReviewsPage } from './patient/pages/ReviewsPage'
import SiteLayout from './website/SiteLayout'
import { Home } from './website/Home'
import { About } from './website/About'
import { BookHospital } from './website/BookHospital'
import { Contact } from './website/Contact'
import DoctorDashboard from './doctor/pages/Dashboard'
import Availability from './doctor/pages/Availability'
import DoctorProfile from './doctor/pages/Profile'
import AdminDashboard from './admin/pages/ClassicOverview'
import ProfileRequests from './admin/pages/ProfileRequests'
import AdminPanel from './admin/pages/AdminPanel'
import AdminLogin from './admin/pages/AdminLogin'
import AdminErrorBoundary from './admin/components/AdminErrorBoundary'
import { isSlotBookable, getConflictingAppointment, isTaken, bookClinic, updateClinic, getClinicAppointments } from './services/store'
import './styles/app.css'

function Routed() {
  const { user, login } = useUser()
  const { showToast } = useToast()
  const [appts, setAppts] = useState(() => getClinicAppointments().filter((a) => a.patientEmail === user?.email))

  useEffect(() => {
    const loadAppointments = () => {
      setAppts(getClinicAppointments().filter((a) => a.patientEmail === user?.email))
    }
    loadAppointments()
    const handleStorageChange = () => loadAppointments()
    window.addEventListener('storage', handleStorageChange)
    return () => window.removeEventListener('storage', handleStorageChange)
  }, [user?.email])

  const allAppointments = getClinicAppointments()

  const book = (doc, date, slot, reason) => {
    const to24 = (t) => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return [h, m] }
    const fmt = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    const [h, m] = to24(slot)
    const slotStart = fmt(h, m)

    if (!isSlotBookable(user.email, doc.id, date, slotStart)) {
      const conflict = getConflictingAppointment(user.email, doc.id, date, slotStart)
      if (conflict) {
        const [year, month, day] = conflict.appointment.date.split('-')
        const [ch, cm] = conflict.appointment.slotStart.split(':')
        const period = ch >= 12 ? 'PM' : 'AM'
        const hour = ch % 12 || 12
        const timeStr = `${hour}:${String(cm).padStart(2, '0')} ${period}`
        showToast(`This slot is within 90 minutes of another appointment on ${day}-${month}-${year} at ${timeStr}.`, 'error')
      } else {
        showToast('This slot is not available. Please pick another time.', 'error')
      }
      return 'limit'
    }
    if (isTaken(doc.id, date, slot)) {
      showToast('That slot is already booked. Please pick another time.', 'error')
      return 'taken'
    }
    const id = Date.now()
    bookClinic(id, doc, user, date, slot, reason)
    setAppts(getClinicAppointments().filter((a) => a.patientEmail === user?.email))
    showToast('Appointment booked successfully', 'success')
    return null
  }

  const reschedule = (id) => (date, slot, reason) => {
    const a = appts.find((x) => x.id === id)
    const to24 = (t) => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return [h, m] }
    const fmt = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    const [h, m] = to24(slot)
    const slotStart = fmt(h, m)

    if (!isSlotBookable(user.email, a.doctorId, date, slotStart, id)) {
      const conflict = getConflictingAppointment(user.email, a.doctorId, date, slotStart, id)
      if (conflict) {
        const [year, month, day] = conflict.appointment.date.split('-')
        const [ch, cm] = conflict.appointment.slotStart.split(':')
        const period = ch >= 12 ? 'PM' : 'AM'
        const hour = ch % 12 || 12
        const timeStr = `${hour}:${String(cm).padStart(2, '0')} ${period}`
        showToast(`This slot is within 90 minutes of another appointment on ${day}-${month}-${year} at ${timeStr}.`, 'error')
      } else {
        showToast('This slot is not available. Please pick another time.', 'error')
      }
      return 'limit'
    }
    if (isTaken(a.doctorId, date, slot, id)) {
      showToast('That slot is already booked. Please pick another time.', 'error')
      return 'taken'
    }
    updateClinic(id, { date, slot, status: 'Pending', reason })
    setAppts(getClinicAppointments().filter((a) => a.patientEmail === user?.email))
    showToast('Appointment rescheduled successfully', 'success')
    return null
  }

  const cancel = (id) => {
    updateClinic(id, { status: 'Cancelled' })
    setAppts(getClinicAppointments().filter((a) => a.patientEmail === user?.email))
    showToast('Appointment cancelled', 'success')
  }

  return (
    <Routes>
      {/* Public website routes */}
      <Route element={<SiteLayout appts={appts} book={book} reschedule={reschedule} cancel={cancel} />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/book-hospital" element={user ? <Navigate to={user.role === 'patient' ? '/patient/doctors' : '/doctors'} /> : <BookHospital />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<AuthPage mode="login" onLogin={login} />} />
        <Route path="/register" element={<AuthPage mode="register" onLogin={login} />} />
        <Route
          path="/doctors"
          element={
            user?.role === 'patient'
              ? <Navigate to="/patient/doctors" replace />
              : <DoctorsPage user={user} onBook={book} existingAppointments={allAppointments} />
          }
        />
        <Route
          path="/doctors/:id/reviews"
          element={
            user?.role === 'patient'
              ? <Navigate to="reviews" replace />
              : <ReviewsPage />
          }
        />
      </Route>

      {/* Patient vertical-sidebar portal */}
      <Route
        element={
          user?.role === 'patient'
            ? <PatientLayout appts={appts} book={book} reschedule={reschedule} cancel={cancel} />
            : <Navigate to="/login" replace />
        }
      >
        <Route
          path="/patient/appointments"
          element={<AppointmentsPage list={appts} onReschedule={reschedule} onCancel={cancel} existingAppointments={allAppointments} />}
        />
        <Route
          path="/patient/doctors"
          element={<DoctorsPage user={user} onBook={book} existingAppointments={allAppointments} />}
        />
        <Route path="/patient/doctors/:id/reviews" element={<ReviewsPage />} />
      </Route>

      {/* Doctor routes */}
      <Route path="/doctor/dashboard" element={user && user.role === 'doctor' ? <DoctorDashboard /> : <Navigate to="/login" />} />
      <Route path="/doctor/availability" element={user && user.role === 'doctor' ? <Availability /> : <Navigate to="/login" />} />
      <Route path="/doctor/profile" element={user && user.role === 'doctor' ? <DoctorProfile /> : <Navigate to="/login" />} />

      {/* Admin routes */}
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminPanel />} />
      <Route path="/admin/overview" element={<AdminDashboard />} />
      <Route path="/admin/profile-requests" element={
        <AdminErrorBoundary>
          {user && user.role === 'admin' ? <ProfileRequests /> : <Navigate to="/admin/login" />}
        </AdminErrorBoundary>
      } />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}

export default function App() {
  return <UserProvider><BrowserRouter><Routed /></BrowserRouter></UserProvider>
}