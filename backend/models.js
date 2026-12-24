import mongoose from 'mongoose'
const { Schema, model } = mongoose
const ref = (m) => ({ type: Schema.Types.ObjectId, ref: m })

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['patient', 'doctor', 'admin'], required: true },
}, { timestamps: true }))

export const Doctor = model('Doctor', new Schema({
  userId: ref('User'),
  name: String,
  homeAddress: String,
  specialization: String,
  experience: String,
  experienceYears: Number,
  fee: Number,
  bio: String,
  license: String,
  hospital: String,
  hospitalRegNo: String,
  receptionContact: String,
  city: String,
  plan: String,
  applicantType: String,
  approval: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Suspended'], default: 'Pending' },
  weeklyAvailability: [{ day: String, start: String, end: String, slotMinutes: Number }],
}, { timestamps: true }))

export const Specialization = model('Specialization', new Schema({
  name: { type: String, required: true, unique: true, trim: true },
}, { timestamps: true }))

const appt = new Schema({
  patientId: ref('User'),
  doctorId: ref('Doctor'),
  patientName: String,
  patientEmail: String,
  patientPhone: String,
  date: { type: String, required: true },
  slotStart: { type: String, required: true },
  slotEnd: String,
  status: { type: String, enum: ['Pending', 'Confirmed', 'Completed', 'Cancelled'], default: 'Pending' },
}, { timestamps: true })

appt.index({ doctorId: 1, date: 1, slotStart: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['Pending', 'Confirmed'] } } })
export const Appointment = model('Appointment', appt)