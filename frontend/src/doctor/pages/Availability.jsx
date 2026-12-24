import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { findDoctor, getDoctors, write, fetchDoctorProfile, updateDoctorAvailability } from '../../services/store'
import { useUser } from '../../shared/context/UserContext'
import { doctors } from '../../services/mockData'
import Sidebar from '../../shared/components/Sidebar'
import PageHeader from '../../shared/components/PageHeader'
import Toast from '../../shared/components/Toast'
import Button from '../../shared/components/Button'
import { Clock, Plus, Trash2, Save, Loader2 } from 'lucide-react'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SLOT_MINUTES_OPTIONS = [15, 20, 30, 45, 60]

const TIME_OPTIONS = []
for (let hour = 6; hour <= 22; hour++) {
  for (let min = 0; min < 60; min += 30) {
    const timeStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`
    TIME_OPTIONS.push(timeStr)
  }
}

function Availability() {
  const navigate = useNavigate()
  const { user } = useUser()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentDoctor, setCurrentDoctor] = useState(null)
  const [availability, setAvailability] = useState([])
  const [selectedDay, setSelectedDay] = useState('Monday')
  const [toast, setToast] = useState(null)
  const [validationErrors, setValidationErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user || user.role !== 'doctor') {
      navigate('/login')
      return
    }
    loadDoctorProfile()
  }, [user, navigate])

  const loadDoctorProfile = async () => {
    setLoading(true)
    setError('')
    try {
      const result = await fetchDoctorProfile()
      if (!result.ok) {
        setError(result.error || 'Failed to load doctor profile')
        setCurrentDoctor(null)
      } else {
        setCurrentDoctor(result.doctor)
        setAvailability(result.doctor?.weeklyAvailability || [])
      }
    } catch (err) {
      setError('Cannot reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const generateTimeSlots = (daySchedule) => {
    if (!daySchedule) return []
    const slots = []
    let current = daySchedule.start
    const end = daySchedule.end
    const slotMinutes = daySchedule.slotMinutes

    while (current < end) {
      const [hours, minutes] = current.split(':').map(Number)
      const endMinutes = minutes + slotMinutes
      const endHours = hours + Math.floor(endMinutes / 60)
      const finalMinutes = endMinutes % 60
      const endTime = `${String(endHours).padStart(2, '0')}:${String(finalMinutes).padStart(2, '0')}`
      
      slots.push({ start: current, end: endTime })
      
      const nextMinutes = minutes + slotMinutes
      const nextHours = hours + Math.floor(nextMinutes / 60)
      const finalNextMinutes = nextMinutes % 60
      current = `${String(nextHours).padStart(2, '0')}:${String(finalNextMinutes).padStart(2, '0')}`
    }
    return slots
  }

  const selectedDaySchedule = availability.find(a => a.day === selectedDay)
  const timeSlots = useMemo(() => generateTimeSlots(selectedDaySchedule), [selectedDaySchedule])

  if (!user || user.role !== 'doctor') return null

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="doctor" />
        <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
          <PageHeader 
            title="Availability Settings"
            subtitle="Manage your weekly schedule"
          />
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <span className="ml-3 text-gray-600">Loading...</span>
          </div>
        </main>
      </div>
    )
  }

  if (error && !currentDoctor) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="doctor" />
        <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
          <PageHeader 
            title="Availability Settings"
            subtitle="Manage your weekly schedule"
          />
          <div className="text-red-600">{error}</div>
        </main>
      </div>
    )
  }

  const handleAvailabilitySave = async () => {
    const errors = {}
    availability.forEach(daySchedule => {
      if (daySchedule.start >= daySchedule.end) {
        errors[daySchedule.day] = 'End time must be later than start time'
      }
    })
    
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors)
      setToast({ message: 'Please fix the validation errors', type: 'error' })
      return
    }
    
    setValidationErrors({})
    setSaving(true)
    try {
      const result = await updateDoctorAvailability(availability)
      if (!result.ok) {
        setToast({ message: result.error || 'Failed to update availability', type: 'error' })
        return
      }
      setCurrentDoctor(result.doctor)
      setToast({ message: 'Availability updated successfully', type: 'success' })
    } catch (err) {
      setToast({ message: 'Cannot reach the server. Is the backend running?', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const addAvailabilityDay = (day) => {
    if (!availability.find(a => a.day === day)) {
      setAvailability([...availability, { day, start: '09:00', end: '17:00', slotMinutes: 30 }])
    }
  }

  const removeAvailabilityDay = (day) => {
    setAvailability(availability.filter(a => a.day !== day))
    setValidationErrors({ ...validationErrors, [day]: undefined })
  }

  const updateAvailability = (day, field, value) => {
    setAvailability(availability.map(a => {
      if (a.day === day) {
        const updated = { ...a, [field]: value }
        // If start time changed and is now after end time, adjust end time
        if (field === 'start' && value >= a.end) {
          const slotMinutes = a.slotMinutes || 30
          const [hours, mins] = value.split(':').map(Number)
          const newEndMinutes = hours * 60 + mins + slotMinutes
          const newEndHours = Math.floor(newEndMinutes / 60)
          const newEndMins = newEndMinutes % 60
          updated.end = `${String(newEndHours).padStart(2, '0')}:${String(newEndMins).padStart(2, '0')}`
        }
        return updated
      }
      return a
    }))
    setValidationErrors({ ...validationErrors, [day]: undefined })
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar userRole="doctor" />
      
      <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
        <PageHeader 
          title="Availability"
          subtitle="Manage your weekly schedule"
        />

        <div className="card p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Weekly Availability</h3>
            <Button variant="primary" icon={Save} onClick={handleAvailabilitySave} disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>

          <div className="space-y-3">
            {DAYS.map(day => {
              const daySchedule = availability.find(a => a.day === day)
              const error = validationErrors[day]
              return (
                <div key={day} className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4 p-4 bg-gray-50 rounded-xl">
                  <div className="w-32 font-medium text-gray-900">{day}</div>
                  
                  {daySchedule ? (
                    <>
                      <div className="flex items-center space-x-2">
                        <select
                          value={daySchedule.start}
                          onChange={(e) => updateAvailability(day, 'start', e.target.value)}
                          className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          {TIME_OPTIONS.map(time => (
                            <option key={time} value={time}>{time}</option>
                          ))}
                        </select>
                        <span className="text-gray-500">to</span>
                        <select
                          value={daySchedule.end}
                          onChange={(e) => updateAvailability(day, 'end', e.target.value)}
                          className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          {TIME_OPTIONS.filter(time => time > daySchedule.start).map(time => (
                            <option key={time} value={time}>{time}</option>
                          ))}
                        </select>
                      </div>
                      <select
                        value={daySchedule.slotMinutes}
                        onChange={(e) => updateAvailability(day, 'slotMinutes', parseInt(e.target.value))}
                        className="px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        {SLOT_MINUTES_OPTIONS.map(min => (
                          <option key={min} value={min}>{min} min</option>
                        ))}
                      </select>
                      <Button 
                        variant="ghost" 
                        icon={Trash2} 
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => removeAvailabilityDay(day)}
                      />
                    </>
                  ) : (
                    <Button 
                      variant="outline" 
                      icon={Plus} 
                      onClick={() => addAvailabilityDay(day)}
                    >
                      Add
                    </Button>
                  )}
                  {error && (
                    <p className="text-red-600 text-sm">{error}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Time Slot Preview</h3>
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {DAYS.map(day => (
                <option key={day} value={day}>{day}</option>
              ))}
            </select>
          </div>

          {timeSlots.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Clock className="mx-auto mb-2 text-gray-300" size={32} />
              <p>No availability set for {selectedDay}</p>
              <p className="text-sm mt-1">Add a time range above to generate slots</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {timeSlots.map((slot, index) => (
                <div key={index} className="flex items-center justify-center p-3 bg-blue-50 rounded-xl">
                  <span className="text-sm sm:text-base font-medium text-gray-900">{slot.start} - {slot.end}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  )
}

export default Availability
