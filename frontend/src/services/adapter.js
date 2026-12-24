// Adapter to map backend response format to frontend expected format

export const adaptUser = (backendUser) => {
  if (!backendUser) return null
  return {
    id: backendUser._id || backendUser.id,
    name: backendUser.name,
    email: backendUser.email,
    phone: backendUser.phone,
    role: backendUser.role
  }
}

export const adaptDoctor = (backendDoctor) => {
  if (!backendDoctor) return null
  return {
    id: backendDoctor._id || backendDoctor.id,
    userId: backendDoctor.userId?._id || backendDoctor.userId,
    name: backendDoctor.name,
    specialization: backendDoctor.specialization,
    experienceYears: backendDoctor.experienceYears,
    fee: backendDoctor.fee,
    hospitalName: backendDoctor.hospital,
    receptionPhone: backendDoctor.city ? `${backendDoctor.hospital}, ${backendDoctor.city}` : backendDoctor.hospital,
    bio: backendDoctor.bio,
    license: backendDoctor.license,
    approval: backendDoctor.approval,
    weeklyAvailability: backendDoctor.weeklyAvailability || [],
    city: backendDoctor.city,
    plan: backendDoctor.plan,
    applicantType: backendDoctor.applicantType
  }
}

export const adaptDoctors = (backendDoctors) => {
  if (!Array.isArray(backendDoctors)) return []
  return backendDoctors.map(adaptDoctor)
}

export const adaptAppointment = (backendAppointment, doctorsList = []) => {
  if (!backendAppointment) return null
  const doctorId = backendAppointment.doctorId?._id || backendAppointment.doctorId
  let doctorName = backendAppointment.doctorId?.name || null
  let doctorSpecialization = backendAppointment.doctorId?.specialization || null
  let fee = backendAppointment.doctorId?.fee || null
  let weeklyAvailability = backendAppointment.doctorId?.weeklyAvailability || null

  // If backend only returned an ObjectId (not populated), look up in doctors list
  if (!doctorName && doctorId && doctorsList.length > 0) {
    const doctor = doctorsList.find(d => String(d.id) === String(doctorId))
    if (doctor) {
      doctorName = doctor.name
      doctorSpecialization = doctor.specialization
      fee = doctor.fee
      weeklyAvailability = doctor.weeklyAvailability
    }
  }

  return {
    id: backendAppointment._id || backendAppointment.id,
    doctorId: doctorId,
    doctorName: doctorName,
    doctorSpecialization: doctorSpecialization,
    fee: fee,
    weeklyAvailability: weeklyAvailability,
    patientId: backendAppointment.patientId?._id || backendAppointment.patientId,
    patientName: backendAppointment.patientName,
    patientEmail: backendAppointment.patientEmail,
    patientPhone: backendAppointment.patientPhone,
    date: backendAppointment.date,
    slotStart: backendAppointment.slotStart,
    slotEnd: backendAppointment.slotEnd,
    status: backendAppointment.status,
    reason: backendAppointment.reason
  }
}

export const adaptAppointments = (backendAppointments, doctorsList = []) => {
  if (!Array.isArray(backendAppointments)) return []
  return backendAppointments.map(apt => adaptAppointment(apt, doctorsList))
}

// For auth responses that include token and user
export const adaptAuthResponse = (backendResponse) => {
  if (!backendResponse) return null
  return {
    token: backendResponse.token,
    user: adaptUser(backendResponse.user)
  }
}
