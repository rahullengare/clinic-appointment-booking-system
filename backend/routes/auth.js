import { Router } from 'express'
import bcrypt from 'bcryptjs'
import nodemailer from 'nodemailer'
import { User, Doctor, Specialization } from '../models.js'
import { sign, auth } from '../auth.js'

const r = Router()
const bad = (res, message, code = 400) => res.status(code).json({ message })
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e || '')
const phoneOk = (p) => /^\d{10}$/.test((p || '').replace(/\D/g, '').slice(-10))
const pub = (u) => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role })

// MediCare+ Email Setup (Apna Gmail aur Google 16-digit App Password dalein)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.MEDICARE_EMAIL || 'medicareplus.official@gmail.com',
    pass: process.env.MEDICARE_EMAIL_PASS || 'xxxx xxxx xxxx xxxx',
  },
})

// GET /api/auth/specializations — Saved specializations fetch karne ke liye
r.get('/specializations', async (req, res) => {
  try {
    const list = await Specialization.find().sort({ name: 1 })
    res.json(list.map((s) => s.name))
  } catch (err) {
    res.status(500).json({ message: 'Failed to load specializations' })
  }
})

r.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body
  if (!name?.trim() || !emailOk(email) || !phoneOk(phone) || (password || '').length < 6) {
    return bad(res, 'Valid name, email, 10-digit phone and password (6+ chars) required.')
  }
  if (await User.findOne({ email })) return bad(res, 'This email is already registered. Please log in.', 409)
  const u = await User.create({ name, email, phone, role: 'patient', passwordHash: await bcrypt.hash(password, 10) })
  res.status(201).json({ token: sign(u), user: pub(u) })
})

// POST /api/auth/doctor-apply — 13 Fields + Auto-Save Specialization + Auto-Email
r.post('/doctor-apply', async (req, res) => {
  try {
    const f = req.body
    const drName = (f.drName || f.name || '').trim()
    const mobile = (f.mobileNumber || f.phone || '').trim()
    const email = (f.email || '').trim().toLowerCase()
    const homeAddress = (f.homeAddress || f.city || '').trim()
    const regNoNmc = (f.regNoNmc || f.regNo || '').trim()
    const specialization = (f.specialization || '').trim()
    const experience = (f.experience || '').trim()
    const fee = Number(f.consultationFee ?? f.fee ?? 0)
    const hospitalName = (f.hospitalName || f.org || '').trim()
    const hospitalRegNoCea = (f.hospitalRegNoCea || '').trim()
    const receptionContact = (f.receptionContact || f.receptionPhone || '').trim()
    const password = f.password || ''

    if (!drName || !emailOk(email) || !phoneOk(mobile) || password.length < 6 || !regNoNmc || !specialization) {
      return bad(res, 'Please fill all required fields properly (6+ char password).')
    }

    if (await User.findOne({ email })) {
      return bad(res, 'This email is already registered. Please log in.', 409)
    }

    // Agar specialization DB me nahi hai toh automatically save karein
    if (specialization) {
      const exists = await Specialization.findOne({
        name: { $regex: new RegExp(`^${specialization.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      })
      if (!exists) {
        await Specialization.create({ name: specialization })
      }
    }

    const formattedName = drName.startsWith('Dr.') ? drName : `Dr. ${drName}`
    const parsedExpYears = parseInt(experience, 10) || 0

    const u = await User.create({
      name: formattedName,
      email,
      phone: mobile,
      role: 'doctor',
      passwordHash: await bcrypt.hash(password, 10),
    })

    await Doctor.create({
      userId: u._id,
      name: formattedName,
      homeAddress,
      specialization,
      experience,
      experienceYears: parsedExpYears,
      fee,
      license: regNoNmc,
      hospital: hospitalName,
      hospitalRegNo: hospitalRegNoCea,
      receptionContact,
      city: homeAddress,
      plan: f.plan || 'Basic',
      applicantType: 'Individual doctor',
      approval: 'Pending',
    })

    // Doctor ko MediCare+ se automatic confirmation email bhejna
    try {
      await transporter.sendMail({
        from: `"MediCare+ Official" <${process.env.MEDICARE_EMAIL || 'medicareplus.official@gmail.com'}>`,
        to: email,
        subject: 'MediCare+ Application Submitted – Under Review',
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2937;">
            <h2 style="color: #0284c7;">Welcome to MediCare+, ${formattedName}!</h2>
            <p>Your application has been submitted to <strong>MediCare+</strong> and is now <strong>under review</strong>.</p>
            <p><strong>Application Summary:</strong></p>
            <ul>
              <li><strong>Reg. No/ NMC:</strong> ${regNoNmc}</li>
              <li><strong>Specialization:</strong> ${specialization}</li>
              <li><strong>Experience (Y/M):</strong> ${experience}</li>
              <li><strong>Consultation Fee:</strong> ₹${fee}</li>
              <li><strong>Hospital Name:</strong> ${hospitalName} (${hospitalRegNoCea})</li>
              <li><strong>Reception Contact:</strong> ${receptionContact}</li>
            </ul>
            <p>Once verification is complete, you will receive an approval mail. All future communication between you and MediCare+ will happen via this email address.</p>
            <p>Best regards,<br/><strong>MediCare+ Verification Team</strong></p>
          </div>
        `,
      })
    } catch (mailErr) {
      console.error('Email sending failed (check Gmail App Password):', mailErr.message)
    }

    res.status(201).json({
      message: 'Your application has been submitted to MediCare+. It is now under review—once verification is complete, you will receive the mail.',
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error while submitting application.' })
  }
})

r.post('/login', async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() })
  if (!u || !(await bcrypt.compare(req.body.password || '', u.passwordHash))) return bad(res, 'Email or password incorrect.', 401)
  if (u.role === 'admin') return bad(res, 'Admins sign in at /admin/login.', 403)
  if (u.role === 'doctor') {
    const d = await Doctor.findOne({ userId: u._id })
    if (d?.approval !== 'Approved') return bad(res, d?.approval === 'Pending' ? 'Your application is waiting for admin approval.' : 'Application not approved.', 403)
  }
  res.json({ token: sign(u), user: pub(u) })
})

export default r