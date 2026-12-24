import { Router } from 'express'
import { Doctor, Appointment, User } from '../models.js'
import { auth, IST, WINDOW_MS } from '../auth.js'
const r = Router()
const addMin = (t, m) => { const [h, mm] = t.split(':').map(Number), e = h * 60 + mm + m; return `${String(Math.floor(e / 60) % 24).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}` }
const valid = (d, t) => /^\d{4}-\d{2}-\d{2}$/.test(d) && /^\d{2}:\d{2}$/.test(t)

r.get('/doctors', async (req, res) => {
  const q = { approval: 'Approved' }
  if (req.query.specialization) q.specialization = req.query.specialization
  if (req.query.q) q.name = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  res.json(await Doctor.find(q).sort({ name: 1 }))
})
r.get('/doctors/:id/slots', async (req, res) => { // slots available for a patient on a date
  const { date, patientId, ignoreId } = req.query
  if (!date) return res.status(400).json({ message: 'Date is required' })

  // Slots already taken by anyone for this doctor on this date
  const taken = await Appointment.find({ doctorId: req.params.id, date, status: { $ne: 'Cancelled' } }).select('slotStart')
  const takenSlots = new Set(taken.map((a) => a.slotStart))

  // If patientId provided, check if patient has any active appointment (same logic as booking route)
  // One active appointment per patient (any doctor) until 1h30 after it starts
  let blockedSlots = []
  let hasActiveAppointment = false
  if (patientId) {
    const activeAppt = await activeFor(patientId, ignoreId)
    if (activeAppt) {
      hasActiveAppointment = true
      // If the active appointment is on the same date, block slots within 90 minutes
      if (activeAppt.date === date) {
        const [h, m] = activeAppt.slotStart.split(':').map(Number)
        const apptMinutes = h * 60 + m
        // Block slots 90 minutes before and after
        for (let offset = -90; offset <= 90; offset += 30) {
          const slotMinutes = apptMinutes + offset
          if (slotMinutes >= 0 && slotMinutes < 24 * 60) {
            const slotH = Math.floor(slotMinutes / 60)
            const slotM = slotMinutes % 60
            const slotStr = `${String(slotH).padStart(2, '0')}:${String(slotM).padStart(2, '0')}`
            blockedSlots.push(slotStr)
          }
        }
      }
    }
  }

  res.json({ taken: Array.from(takenSlots), blocked: [...new Set(blockedSlots)], hasActiveAppointment })
})

// One active appointment per patient (any doctor) until 1h30 after it starts.
const activeFor = async (patientId, ignoreId) => {
  const list = await Appointment.find({ patientId, status: { $in: ['Pending', 'Confirmed'] }, _id: { $ne: ignoreId } })
  return list.filter((a) => Date.now() < IST(a.date, a.slotStart) + WINDOW_MS).sort((a, b) => IST(a.date, a.slotStart) - IST(b.date, b.slotStart))[0]
}
r.post('/appointments', auth('patient'), async (req, res) => {
  const { doctorId, date, slotStart, reason } = req.body
  if (!valid(date, slotStart)) return res.status(400).json({ message: 'Choose a valid date and time.' })
  if (IST(date, slotStart) < Date.now()) return res.status(400).json({ message: 'That time has already passed.' })
  const doctor = await Doctor.findOne({ _id: doctorId, approval: 'Approved' })
  if (!doctor) return res.status(404).json({ message: 'Doctor not available.' })
  const act = await activeFor(req.user.id)
  if (act) return res.status(409).json({ code: 'PATIENT_LIMIT', message: `You already have an appointment on ${act.date} at ${act.slotStart}.`, bookableAfter: new Date(IST(act.date, act.slotStart) + WINDOW_MS) })
  const me = await User.findById(req.user.id)
  try {
    const a = await Appointment.create({ patientId: me._id, doctorId, patientName: me.name, patientEmail: me.email, patientPhone: me.phone, date, slotStart, slotEnd: addMin(slotStart, 30), reason: reason || 'Booked online' })
    res.status(201).json(a)
  } catch (e) { if (e.code === 11000) return res.status(409).json({ code: 'SLOT_TAKEN', message: 'That slot is already booked. Please pick another time.' }); throw e }
})
r.get('/appointments/mine', auth('patient'), async (req, res) => {
  const list = await Appointment.find({ patientId: req.user.id }).populate('doctorId', 'name specialization fee weeklyAvailability').sort({ date: 1, slotStart: 1 })
  res.json(list)
})
r.patch('/appointments/:id/cancel', auth('patient'), async (req, res) => {
  const a = await Appointment.findOneAndUpdate({ _id: req.params.id, patientId: req.user.id, status: { $in: ['Pending', 'Confirmed'] } }, { status: 'Cancelled' }, { new: true })
  a ? res.json(a) : res.status(404).json({ message: 'Appointment not found or already closed.' })
})
r.patch('/appointments/:id/reschedule', auth('patient'), async (req, res) => {
  const { date, slotStart, reason } = req.body
  if (!valid(date, slotStart) || IST(date, slotStart) < Date.now()) return res.status(400).json({ message: 'Choose a valid future date and time.' })
  try {
    const a = await Appointment.findOneAndUpdate({ _id: req.params.id, patientId: req.user.id, status: { $in: ['Pending', 'Confirmed'] } }, { date, slotStart, slotEnd: addMin(slotStart, 30), status: 'Pending', ...(reason && { reason }) }, { new: true })
    a ? res.json(a) : res.status(404).json({ message: 'Appointment not found.' })
  } catch (e) { if (e.code === 11000) return res.status(409).json({ code: 'SLOT_TAKEN', message: 'That slot is already booked.' }); throw e }
})
export default r
