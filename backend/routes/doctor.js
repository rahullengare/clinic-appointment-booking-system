import { Router } from 'express'
import mongoose from 'mongoose'
import { Doctor, Appointment } from '../models.js'
import { auth } from '../auth.js'
const r = Router()
r.use(auth('doctor'))
const mine = (req) => Doctor.findOne({ userId: new mongoose.Types.ObjectId(req.user.id) })
const NEXT = { Pending: ['Confirmed', 'Cancelled'], Confirmed: ['Completed', 'Cancelled'] }

r.get('/profile', async (req, res) => {
  const d = await mine(req)
  if (!d) return res.status(404).json({ message: 'Doctor profile not found' })
  res.json(d)
})
r.put('/availability', async (req, res) => {
  const list = (req.body.weeklyAvailability || []).filter((x) => x.day && /^\d{2}:\d{2}$/.test(x.start) && /^\d{2}:\d{2}$/.test(x.end) && x.start < x.end)
  res.json(await Doctor.findOneAndUpdate({ userId: new mongoose.Types.ObjectId(req.user.id) }, { weeklyAvailability: list }, { new: true }))
})
r.get('/appointments', async (req, res) => { // ?date=YYYY-MM-DD optional, sorted by time
  const d = await mine(req); const q = { doctorId: d._id }; if (req.query.date) q.date = req.query.date
  res.json(await Appointment.find(q).populate('doctorId').sort({ date: 1, slotStart: 1 }))
})
r.patch('/appointments/:id/status', async (req, res) => {
  const d = await mine(req); const a = await Appointment.findOne({ _id: req.params.id, doctorId: d._id })
  if (!a) return res.status(404).json({ message: 'Appointment not found.' })
  if (!(NEXT[a.status] || []).includes(req.body.status)) return res.status(400).json({ message: `Cannot change ${a.status} to ${req.body.status}.` })
  a.status = req.body.status; await a.save(); res.json(a)
})
export default r
