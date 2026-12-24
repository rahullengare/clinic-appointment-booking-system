import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, Doctor, Appointment } from './models.js'
import authRoutes from './routes/auth.js'
import patientRoutes from './routes/patient.js'
import doctorRoutes from './routes/doctor.js'
import adminRoutes from './routes/admin.js'

const app = express()
app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()) }))
app.use(express.json())
app.get('/api/health', (_q, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }))
app.use('/api/auth', authRoutes)
app.use('/api', patientRoutes)
app.use('/api/doctor', doctorRoutes)
app.use('/api/admin', adminRoutes)
app.use((err, _q, res, _n) => { console.error(err); res.status(500).json({ message: 'Server error' }) }) // eslint-disable-line no-unused-vars

const uri = process.env.MONGO_URI
if (!uri || uri.includes('<db_password>')) { console.error('Put your real MongoDB password in backend/.env (MONGO_URI).'); process.exit(1) }
await mongoose.connect(uri)
await Promise.all([User.init(), Doctor.init(), Appointment.syncIndexes()])
if (!(await User.findOne({ role: 'admin' }))) {
  await User.create({ name: 'Admin', email: process.env.ADMIN_EMAIL, role: 'admin', passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) })
  console.log('Admin created:', process.env.ADMIN_EMAIL)
}
app.listen(process.env.PORT || 5000, () => console.log('API running on port', process.env.PORT || 5000))
