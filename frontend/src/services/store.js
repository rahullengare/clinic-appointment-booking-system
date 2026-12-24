// Shared browser store. Replace each function body with an API call (VITE_API_URL) when the backend is ready.
import { doctors as seedDoctors, appointments as seedAppts } from './mockData'
import { apiPost, apiGet, apiPut, apiPatch, setToken } from './api.js'
import { adaptAuthResponse, adaptDoctors, adaptDoctor, adaptAppointments, adaptAppointment } from './adapter.js'

const USE_API = import.meta.env.VITE_USE_API === 'true'

export const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
export const write = (k, v) => localStorage.setItem(k, JSON.stringify(v))

const SEED_USERS = [
  { id: 900, name: 'Admin', email: 'admin@medicare.in', password: 'admin123', role: 'admin' },
  { id: 1, name: 'Dr. Rajesh Kumar', email: 'doctor@medicare.in', password: 'doctor123', role: 'doctor', doctorId: 1 },
  { id: 901, name: 'Demo Patient', email: 'patient@medicare.in', password: 'patient123', role: 'patient' },
]

export const getUsers = () => read('mc_users', SEED_USERS)
export const getDoctors = () => read('mc_doctors', seedDoctors.map((d) => ({ ...d, approval: 'Approved' })))
export const getApprovedDoctors = () => getDoctors().filter((d) => d.approval === 'Approved')
export const findDoctor = (id) => getDoctors().find((d) => String(d.id) === String(id))

export async function fetchDoctors(filters = {}) {
  if (USE_API) {
    try {
      const queryParams = new URLSearchParams()
      if (filters.specialization) queryParams.append('specialization', filters.specialization)
      if (filters.q) queryParams.append('q', filters.q)
      const url = `/doctors${queryParams.toString() ? '?' + queryParams.toString() : ''}`
      const result = await apiGet(url)
      if (result.error) return { ok: false, error: result.error, doctors: [] }
      return { ok: true, doctors: adaptDoctors(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', doctors: [] }
    }
  }
  let doctors = getApprovedDoctors()
  if (filters.specialization) doctors = doctors.filter(d => d.specialization === filters.specialization)
  if (filters.q) doctors = doctors.filter(d => d.name.toLowerCase().includes(filters.q.toLowerCase()))
  return { ok: true, doctors }
}

export async function fetchDoctorProfile() {
  if (USE_API) {
    try {
      const result = await apiGet('/doctor/profile')
      if (result.error) return { ok: false, error: result.error, doctor: null }
      return { ok: true, doctor: adaptDoctor(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', doctor: null }
    }
  }
  const user = getUsers().find(u => u.role === 'doctor')
  if (!user) return { ok: false, error: 'Doctor profile not found', doctor: null }
  const doctor = findDoctor(user.doctorId || user.id)
  return doctor ? { ok: true, doctor } : { ok: false, error: 'Doctor profile not found', doctor: null }
}

export async function fetchDoctorAppointments(date = null) {
  if (USE_API) {
    try {
      const url = date ? `/doctor/appointments?date=${date}` : '/doctor/appointments'
      const result = await apiGet(url)
      if (result.error) return { ok: false, error: result.error, appointments: [] }
      // Pass doctors list for fallback lookup if doctorId is not populated
      const doctors = getDoctors()
      return { ok: true, appointments: adaptAppointments(result.data, doctors) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointments: [] }
    }
  }
  const appointments = getClinicAppointments()
  if (date) return { ok: true, appointments: appointments.filter(a => a.date === date) }
  return { ok: true, appointments }
}

export async function updateDoctorAvailability(weeklyAvailability) {
  if (USE_API) {
    try {
      const result = await apiPut('/doctor/availability', { weeklyAvailability })
      if (result.error) return { ok: false, error: result.error, doctor: null }
      return { ok: true, doctor: adaptDoctor(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', doctor: null }
    }
  }
  const doctors = getDoctors()
  const user = getUsers().find(u => u.role === 'doctor')
  if (!user) return { ok: false, error: 'Doctor not found' }
  const updatedDoctors = doctors.map(d => 
    String(d.id) === String(user.doctorId || user.id) ? { ...d, weeklyAvailability } : d
  )
  write('mc_doctors', updatedDoctors)
  return { ok: true, doctor: updatedDoctors.find(d => String(d.id) === String(user.doctorId || user.id)) }
}

export async function updateAppointmentStatus(appointmentId, status) {
  if (USE_API) {
    try {
      const result = await apiPatch(`/doctor/appointments/${appointmentId}/status`, { status })
      if (result.error) return { ok: false, error: result.error, appointment: null }
      return { ok: true, appointment: adaptAppointment(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointment: null }
    }
  }
  const appointments = getClinicAppointments()
  const appointment = appointments.find(a => String(a.id) === String(appointmentId))
  if (!appointment) return { ok: false, error: 'Appointment not found' }
  const updatedAppointments = appointments.map(a => 
    String(a.id) === String(appointmentId) ? { ...a, status } : a
  )
  saveClinic(updatedAppointments)
  return { ok: true, appointment: updatedAppointments.find(a => String(a.id) === String(appointmentId)) }
}

export async function fetchPatientAppointments() {
  if (USE_API) {
    try {
      const result = await apiGet('/appointments/mine')
      if (result.error) return { ok: false, error: result.error, appointments: [] }
      // Pass doctors list for fallback lookup if doctorId is not populated
      const doctors = getDoctors()
      return { ok: true, appointments: adaptAppointments(result.data, doctors) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointments: [] }
    }
  }
  const appointments = getClinicAppointments()
  return { ok: true, appointments }
}

export async function cancelPatientAppointment(appointmentId) {
  if (USE_API) {
    try {
      const result = await apiPatch(`/appointments/${appointmentId}/cancel`)
      if (result.error) return { ok: false, error: result.error, appointment: null }
      return { ok: true, appointment: adaptAppointment(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointment: null }
    }
  }
  const appointments = getClinicAppointments()
  const appointment = appointments.find(a => String(a.id) === String(appointmentId))
  if (!appointment) return { ok: false, error: 'Appointment not found' }
  const updatedAppointments = appointments.map(a => 
    String(a.id) === String(appointmentId) ? { ...a, status: 'Cancelled' } : a
  )
  saveClinic(updatedAppointments)
  return { ok: true, appointment: updatedAppointments.find(a => String(a.id) === String(appointmentId)) }
}

export async function reschedulePatientAppointment(appointmentId, date, slotStart, reason) {
  if (USE_API) {
    try {
      const result = await apiPatch(`/appointments/${appointmentId}/reschedule`, { date, slotStart, reason })
      if (result.error) return { ok: false, error: result.error, appointment: null }
      return { ok: true, appointment: adaptAppointment(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointment: null }
    }
  }
  const appointments = getClinicAppointments()
  const appointment = appointments.find(a => String(a.id) === String(appointmentId))
  if (!appointment) return { ok: false, error: 'Appointment not found' }
  const [slotStartFormatted, slotEnd] = range(slotStart)
  const updatedAppointments = appointments.map(a => 
    String(a.id) === String(appointmentId) ? { ...a, date, slotStart: slotStartFormatted, slotEnd, status: 'Pending', reason } : a
  )
  saveClinic(updatedAppointments)
  return { ok: true, appointment: updatedAppointments.find(a => String(a.id) === String(appointmentId)) }
}

export async function bookAppointment(doctorId, date, slot, reason = 'Booked online') {
  if (USE_API) {
    try {
      const result = await apiPost('/appointments', { doctorId, date, slotStart: slot, reason })
      if (result.error) return { ok: false, error: result.error, appointment: null }
      return { ok: true, appointment: adaptAppointment(result.data) }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?', appointment: null }
    }
  }
  // Browser mode - not used here, kept for compatibility
  return { ok: false, error: 'Booking not supported in browser mode' }
}

const dup = (users, email) => users.some((u) => u.email.toLowerCase() === email.toLowerCase())

export async function registerUser(f) { // patients only; doctors apply via Book our Hospital
  if (USE_API) {
    try {
      const result = await apiPost('/auth/register', f)
      if (result.error) return { ok: false, error: result.error }
      const adapted = adaptAuthResponse(result.data)
      if (adapted?.token) setToken(adapted.token)
      return adapted ? { ok: true, user: adapted.user } : { ok: false, error: 'Registration failed' }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?' }
    }
  }
  const users = getUsers()
  if (dup(users, f.email)) return { ok: false, error: 'This email is already registered. Please log in.' }
  const user = { id: Date.now(), name: f.name, email: f.email, phone: f.phone, password: f.password, role: 'patient' }
  write('mc_users', [...users, user])
  return { ok: true, user: strip(user) }
}

export async function applyAsDoctor(f) {
  if (USE_API) {
    try {
      const result = await apiPost('/auth/doctor-apply', f)
      if (result.error) return { ok: false, error: result.error }
      return { ok: true }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?' }
    }
  }
  const users = getUsers()
  if (dup(users, f.email)) return { ok: false, error: 'This email is already registered. Use a different email.' }
  const userId = Date.now()
  const capitalizedName = f.name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
  const formattedPhone = f.phone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '')
  const finalPhone = formattedPhone.length === 10 ? `+91 ${formattedPhone.slice(0, 5)} ${formattedPhone.slice(5)}` : f.phone
  const formattedReceptionPhone = f.receptionPhone ? f.receptionPhone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '') : ''
  const finalReceptionPhone = formattedReceptionPhone.length === 10 ? `+91 ${formattedReceptionPhone.slice(0, 5)} ${formattedReceptionPhone.slice(5)}` : f.receptionPhone
  const capitalizedSpecialization = f.specialization.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
  const capitalizedHospital = f.org ? f.org.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ') : ''
  write('mc_users', [...users, { id: userId, name: capitalizedName, email: f.email, phone: finalPhone, password: f.password, role: 'doctor' }])
  const { password, ...app } = f // eslint-disable-line no-unused-vars
  write('mc_applications', [{ ...app, id: userId, status: 'Pending' }, ...getApplications()])
  return { ok: true }
}

const find = (email, password) => getUsers().find((x) => x.email.toLowerCase() === email.toLowerCase() && x.password === password)

export async function loginUser(email, password) {
  if (USE_API) {
    try {
      const result = await apiPost('/auth/login', { email, password })
      if (result.error) return { ok: false, error: result.error }
      const adapted = adaptAuthResponse(result.data)
      if (adapted?.token) setToken(adapted.token)
      return adapted ? { ok: true, user: adapted.user } : { ok: false, error: 'Login failed' }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?' }
    }
  }
  const u = find(email, password)
  if (!u) return { ok: false, error: 'Email or password is incorrect.' }
  if (u.role === 'admin') return { ok: false, error: 'Admins sign in at /admin/login.' }
  if (u.role === 'doctor') {
    const d = findDoctor(u.doctorId || u.id)
    if (d && d.approval !== 'Approved') return { ok: false, error: d.approval === 'Pending' ? 'Your application is waiting for admin approval. You can log in once it is approved.' : `Your account is ${d.approval.toLowerCase()}. Please contact the admin.` }
  }
  return { ok: true, user: strip(u) }
}
export async function loginAdmin(email, password) {
  if (USE_API) {
    try {
      const result = await apiPost('/auth/admin/login', { email, password })
      if (result.error) return { ok: false, error: result.error }
      const adapted = adaptAuthResponse(result.data)
      if (adapted?.token) setToken(adapted.token)
      return adapted ? { ok: true, user: adapted.user } : { ok: false, error: 'Login failed' }
    } catch (err) {
      return { ok: false, error: 'Cannot reach the server. Is the backend running?' }
    }
  }
  const u = find(email, password)
  return u && u.role === 'admin' ? { ok: true, user: strip(u) } : { ok: false, error: 'Admin email or password is incorrect.' }
}
const strip = ({ password, ...u }) => u // eslint-disable-line no-unused-vars

export const reviewApplication = (id, status) => {
  const applications = getApplications()
  const application = applications.find((a) => a.id === id)
  if (status === 'Approved' && application) {
    const users = getUsers()
    const user = users.find((u) => u.id === id)
    if (user) {
      const doctorId = Date.now()
      const capitalizedName = application.name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
      const formattedPhone = application.phone ? application.phone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '') : ''
      const finalPhone = formattedPhone.length === 10 ? `+91 ${formattedPhone.slice(0, 5)} ${formattedPhone.slice(5)}` : application.phone
      const formattedReceptionPhone = application.receptionPhone ? application.receptionPhone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '') : ''
      const finalReceptionPhone = formattedReceptionPhone.length === 10 ? `+91 ${formattedReceptionPhone.slice(0, 5)} ${formattedReceptionPhone.slice(5)}` : application.receptionPhone
      const capitalizedSpecialization = application.specialization.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
      const capitalizedHospital = application.org ? application.org.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ') : ''
      const newDoctor = {
        id: doctorId,
        name: capitalizedName.startsWith('Dr') ? capitalizedName : `Dr. ${capitalizedName}`,
        specialization: capitalizedSpecialization,
        experienceYears: Number(application.experienceYears),
        fee: Number(application.fee),
        bio: application.bio || `${capitalizedHospital}, ${application.city}`,
        license: application.regNo,
        hospitalName: capitalizedHospital,
        receptionPhone: finalReceptionPhone,
        approval: 'Approved',
        weeklyAvailability: [],
      }
      write('mc_doctors', [...getDoctors(), newDoctor])
      const updatedUsers = users.map((u) => (u.id === id ? { ...u, doctorId } : u))
      write('mc_users', updatedUsers)
    }
  }
  write('mc_applications', applications.map((a) => (a.id === id ? { ...a, status } : a)))
}
export const getClinicAppointments = () => read('clinicAppointments', seedAppts)

export const setDoctorApproval = (id, approval) =>
  write('mc_doctors', getDoctors().map((d) => (d.id === id ? { ...d, approval } : d)))

// Doctor dashboard reads these keys (clinicAppointments + clinicDataVersion).
const clinic = () => read('clinicAppointments', seedAppts)
const saveClinic = (list) => { write('clinicAppointments', list); localStorage.setItem('clinicDataVersion', 'v4') }
const to24 = (t) => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap === 'PM' && h < 12) h += 12; if (ap === 'AM' && h === 12) h = 0; return [h, m] }
const fmt = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
const range = (slot) => { const [h, m] = to24(slot); const e = h * 60 + m + 30; return [fmt(h, m), fmt(Math.floor(e / 60) % 24, e % 60)] }

export const isTaken = (doctorId, date, slot, ignoreId) => {
  const [s] = range(slot)
  return clinic().some((a) => a.id !== ignoreId && a.doctorId === doctorId && a.date === date && a.slotStart === s && a.status !== 'Cancelled')
}
const WINDOW_MS = 90 * 60 * 1000 // 1 hour 30 minutes
export const startMs = (a) => new Date(`${a.date}T${a.slotStart}:00`).getTime()
export const isHistory = (a) => a.status === 'Cancelled' || a.status === 'Completed' || Date.now() >= startMs(a) + WINDOW_MS
// A patient may hold only ONE active appointment (any doctor) until 1h30 after its start time.
export const activeBooking = (email, ignoreId) => clinic()
  .filter((a) => a.patientEmail === email && String(a.id) !== String(ignoreId) && (a.status === 'Pending' || a.status === 'Confirmed') && Date.now() < startMs(a) + WINDOW_MS)
  .sort((a, b) => startMs(a) - startMs(b))[0]
export const bookableAfter = (a) => new Date(startMs(a) + WINDOW_MS)

// Convert time string "HH:MM" to minutes from midnight
// Accepts "09:30", "9:30 AM", "09:30 - 10:00" formats
// Returns null for missing or invalid input
const timeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== 'string') return null
  // Handle "HH:MM - HH:MM" format (take first part)
  const timePart = timeStr.split(' - ')[0].trim()
  if (!timePart) return null
  const [h, m] = timePart.split(':').map(Number)
  if (isNaN(h) || isNaN(m)) return null
  return h * 60 + m
}

// Check if a slot is bookable for a patient (gap of at least 90 minutes from other active appointments)
export const isSlotBookable = (patientEmail, doctorId, date, slotStart, ignoreAppointmentId = null, appointmentsList = null) => {
  const slotMinutes = timeToMinutes(slotStart)
  if (slotMinutes === null) return false

  const appointments = appointmentsList || clinic()

  return !appointments.some((a) => {
    // Skip the appointment being rescheduled
    if (ignoreAppointmentId !== null && String(a.id) === String(ignoreAppointmentId)) return false

    // Only check active appointments
    if (a.patientEmail !== patientEmail) return false
    if (a.status !== 'Pending' && a.status !== 'Confirmed') return false

    // Check 90-minute gap rule for same-day appointments (applies to all doctors)
    if (a.date === date) {
      const existingMinutes = timeToMinutes(a.slotStart)
      if (existingMinutes === null) return false
      const diff = Math.abs(slotMinutes - existingMinutes)
      // Allow exactly 90 minutes (diff < 90 means blocked, diff >= 90 means allowed)
      if (diff < 90) {
        return true
      }
    }

    return false
  })
}

// Get the conflicting appointment if any
export const getConflictingAppointment = (patientEmail, doctorId, date, slotStart, ignoreAppointmentId = null, appointmentsList = null) => {
  const slotMinutes = timeToMinutes(slotStart)
  if (slotMinutes === null) return null

  const appointments = appointmentsList || clinic()

  for (const a of appointments) {
    if (ignoreAppointmentId !== null && String(a.id) === String(ignoreAppointmentId)) continue
    if (a.patientEmail !== patientEmail) continue
    if (a.status !== 'Pending' && a.status !== 'Confirmed') continue

    if (a.date === date) {
      const existingMinutes = timeToMinutes(a.slotStart)
      if (existingMinutes === null) continue
      const diff = Math.abs(slotMinutes - existingMinutes)
      if (diff < 90) {
        return { type: 'within_90min', appointment: a }
      }
    }
  }

  return null
}

export function bookClinic(id, doctor, patient, date, slot, reason = 'Booked online') {
  const [slotStart, slotEnd] = range(slot)
  saveClinic([{ id, doctorId: doctor.id, patientName: patient.name, patientEmail: patient.email, patientPhone: patient.phone || '', date, slotStart, slotEnd, status: 'Pending', reason }, ...clinic()])
}
export function updateClinic(id, patch) {
  if (patch.slot) { [patch.slotStart, patch.slotEnd] = range(patch.slot); delete patch.slot }
  saveClinic(clinic().map((a) => (String(a.id) === String(id) ? { ...a, ...patch } : a)))
}

export const getApplications = () => read('mc_applications', [])
export const addApplication = (a) => write('mc_applications', [{ ...a, id: Date.now(), status: 'Pending' }, ...getApplications()])
export const setApplicationStatus = (id, status) => write('mc_applications', getApplications().map((a) => (a.id === id ? { ...a, status } : a)))
export const addEnquiry = (e) => write('mc_enquiries', [{ ...e, id: Date.now() }, ...read('mc_enquiries', [])])

// Reviews
const SEED_REVIEWS = [
  { id: 1, doctorId: 1, appointmentId: 1001, patientEmail: 'patient@medicare.in', patientName: 'Demo Patient', rating: 5, comment: 'Excellent doctor! Very professional and caring.', date: '2026-12-15' },
  { id: 2, doctorId: 1, appointmentId: 1002, patientEmail: 'rahul@example.com', patientName: 'Rahul Sharma', rating: 4, comment: 'Great experience, though the wait time was a bit long.', date: '2026-12-18' },
  { id: 3, doctorId: 2, appointmentId: 1003, patientEmail: 'priya@example.com', patientName: 'Priya Patel', rating: 5, comment: 'Dr. Priya is amazing! She explained everything clearly.', date: '2026-12-20' },
  { id: 4, doctorId: 2, appointmentId: 1004, patientEmail: 'amit@example.com', patientName: 'Amit Kumar', rating: 4, comment: 'Very satisfied with the treatment.', date: '2026-12-21' },
]

export const getReviews = (doctorId) => read('mc_reviews', SEED_REVIEWS).filter((r) => r.doctorId === doctorId)
export const addReview = (review) => {
  const reviews = read('mc_reviews', SEED_REVIEWS)
  write('mc_reviews', [{ ...review, id: Date.now(), date: new Date().toISOString().split('T')[0] }, ...reviews])
}
export const getAverageRating = (doctorId) => {
  const reviews = getReviews(doctorId)
  if (reviews.length === 0) return 0
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  return (sum / reviews.length).toFixed(1)
}
export const hasReviewed = (appointmentId) => {
  const reviews = read('mc_reviews', SEED_REVIEWS)
  return reviews.some((r) => r.appointmentId === appointmentId)
}

// Profile Change Requests
export const addProfileRequest = (doctorId, changes) => {
  try {
    const requests = getProfileRequests()
    // Remove any existing pending request for this doctor
    const filtered = requests.filter(r => !(String(r.doctorId) === String(doctorId) && r.status === 'Pending'))
    const newRequest = {
      id: Date.now(),
      doctorId: String(doctorId),
      changes,
      status: 'Pending',
      requestedAt: new Date().toISOString()
    }
    write('mc_profile_requests', [newRequest, ...filtered])
    return newRequest
  } catch (e) {
    console.error('Error adding profile request:', e)
    return null
  }
}

export const getProfileRequests = () => {
  try {
    const data = localStorage.getItem('mc_profile_requests')
    if (!data) return []
    const parsed = JSON.parse(data)
    return Array.isArray(parsed) ? parsed : []
  } catch (e) {
    console.error('Error reading profile requests:', e)
    return []
  }
}

export const getDoctorProfileRequest = (doctorId) => {
  try {
    const requests = getProfileRequests()
    return requests.find(r => String(r.doctorId) === String(doctorId))
  } catch (e) {
    console.error('Error getting doctor profile request:', e)
    return null
  }
}

export const cancelProfileRequest = (id) => {
  try {
    const requests = getProfileRequests()
    const filtered = requests.filter(r => String(r.id) !== String(id))
    write('mc_profile_requests', filtered)
    return true
  } catch (e) {
    console.error('Error canceling profile request:', e)
    return false
  }
}

export const approveProfileChange = (id) => {
  try {
    const requests = getProfileRequests()
    const request = requests.find(r => String(r.id) === String(id))
    if (!request) return false
    
    // Apply changes to doctor
    const doctors = getDoctors()
    const updatedDoctors = doctors.map(d => {
      if (String(d.id) === String(request.doctorId)) {
        const updated = { ...d, ...request.changes }
        // Capitalize name and specialization
        if (updated.name) {
          updated.name = updated.name.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
        }
        if (updated.specialization) {
          updated.specialization = updated.specialization.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
        }
        // Format phone number if changed
        if (updated.receptionPhone) {
          const normalized = updated.receptionPhone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '')
          if (normalized.length === 10) {
            updated.receptionPhone = `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`
          }
        }
        return updated
      }
      return d
    })
    write('mc_doctors', updatedDoctors)
    
    // Update request status
    const updatedRequests = requests.map(r => 
      String(r.id) === String(id) ? { ...r, status: 'Approved' } : r
    )
    write('mc_profile_requests', updatedRequests)
    return true
  } catch (e) {
    console.error('Error approving profile change:', e)
    return false
  }
}

export const rejectProfileChange = (id, reason) => {
  try {
    const requests = getProfileRequests()
    const updatedRequests = requests.map(r => 
      String(r.id) === String(id) ? { ...r, status: 'Rejected', rejectionReason: reason } : r
    )
    write('mc_profile_requests', updatedRequests)
    return true
  } catch (e) {
    console.error('Error rejecting profile change:', e)
    return false
  }
}
