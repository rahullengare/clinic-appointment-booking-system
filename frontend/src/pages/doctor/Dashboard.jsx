import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { findDoctor } from '../../store'
import { useUser } from '../../contexts/UserContext'
import { doctors, appointments } from '../../data/mockData'
import Sidebar from '../../components/Sidebar'
import PageHeader from '../../components/PageHeader'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import EmptyState from '../../components/EmptyState'
import Toast from '../../components/Toast'
import Button from '../../components/Button'
import { Calendar, CalendarDays, Clock, CheckCircle, XCircle, User, ChevronLeft, ChevronRight, Phone, Mail, Ban } from 'lucide-react'

function DoctorDashboard() {
  const navigate = useNavigate()
  const { user } = useUser()
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [weekOffset, setWeekOffset] = useState(0)
  const [statusFilter, setStatusFilter] = useState('All')
  const [toast, setToast] = useState(null)
  const [appointmentsList, setAppointmentsList] = useState(() => {
    const saved = localStorage.getItem('clinicAppointments')
    const version = localStorage.getItem('clinicDataVersion')
    if (saved && version === 'v4') {
      try {
        return JSON.parse(saved)
      } catch {
        return appointments
      }
    }
    return appointments
  })

  useEffect(() => {
    if (!user || user.role !== 'doctor') {
      navigate('/login')
    }
  }, [user, navigate])

  useEffect(() => {
    localStorage.setItem('clinicDataVersion', 'v4')
    localStorage.setItem('clinicAppointments', JSON.stringify(appointmentsList))
  }, [appointmentsList])

  const currentDoctor = findDoctor(user?.doctorId || user?.id)
  const doctorId = currentDoctor?.id

  const dayAppointments = useMemo(() => {
    if (!doctorId) return []
    const filtered = appointmentsList
      .filter(apt => apt.doctorId === doctorId && apt.date === selectedDate)
    if (statusFilter !== 'All') {
      return filtered.filter(apt => apt.status === statusFilter).sort((a, b) => a.slotStart.localeCompare(b.slotStart))
    }
    return filtered.sort((a, b) => a.slotStart.localeCompare(b.slotStart))
  }, [appointmentsList, selectedDate, doctorId, statusFilter])

  const weekDates = useMemo(() => {
    if (!doctorId) return []
    const dates = []
    const today = new Date()
    const startOfWeek = new Date(today)
    startOfWeek.setDate(today.getDate() - today.getDay() + (weekOffset * 7))

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek)
      date.setDate(startOfWeek.getDate() + i)
      const dateStr = date.toISOString().split('T')[0]
      const count = appointmentsList.filter(
        apt => String(apt.doctorId) === String(doctorId) && apt.date === dateStr
      ).length
      dates.push({
        date: dateStr,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        dateNum: date.getDate(),
        count,
        countLabel: count === 1 ? '1 appt' : `${count} appts`
      })
    }
    return dates
  }, [appointmentsList, doctorId, weekOffset])

  if (!user || user.role !== 'doctor') return null

  if (!currentDoctor) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="doctor" />
        <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
          <PageHeader 
            title="Doctor Schedule"
            subtitle="Manage your daily appointments"
          />
          <EmptyState 
            icon={User}
            title="Doctor profile not found"
            description="Your doctor profile could not be found. Please contact the admin."
          />
        </main>
      </div>
    )
  }

  const stats = {
    total: dayAppointments.length,
    pending: dayAppointments.filter(apt => apt.status === 'Pending').length,
    confirmed: dayAppointments.filter(apt => apt.status === 'Confirmed').length,
    completed: dayAppointments.filter(apt => apt.status === 'Completed').length,
    cancelled: dayAppointments.filter(apt => apt.status === 'Cancelled').length
  }

  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return '??'
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const updateStatus = (id, newStatus) => {
    setAppointmentsList(appointmentsList.map(apt => 
      apt.id === id ? { ...apt, status: newStatus } : apt
    ))
    setToast({ message: `Appointment ${newStatus}`, type: 'success' })
  }

  const isFutureDate = (dateStr) => {
    const today = new Date().toISOString().split('T')[0]
    return dateStr > today
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
  };

  const formattedDate = new Date(selectedDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar userRole="doctor" />

      <main className="flex-1 ml-64 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
        <PageHeader 
          title="Doctor Schedule"
          subtitle="Manage your daily appointments"
        />

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          <div className="flex items-center space-x-2">
            <Calendar className="text-gray-400" size={20} />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <p className="text-sm text-gray-500">{formattedDate}</p>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled'].map((filter) => (
            <button
              key={filter}
              onClick={() => setStatusFilter(filter)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === filter
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          <button
            onClick={() => setWeekOffset(weekOffset - 1)}
            className="flex-shrink-0 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ChevronLeft size={20} className="text-gray-600" />
          </button>
          <button
            onClick={() => {
              setWeekOffset(0)
              setSelectedDate(new Date().toISOString().split('T')[0])
            }}
            className="flex-shrink-0 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
          >
            Today
          </button>
          {weekDates.map(({ date, day, dateNum, countLabel }) => (
            <button
              key={date}
              onClick={() => setSelectedDate(date)}
              className={`
                flex-shrink-0 px-4 py-3 rounded-xl border-2 transition-all
                ${selectedDate === date
                  ? 'border-blue-600 bg-blue-50 text-blue-600'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
                }
              `}
            >
              <div className="text-xs font-medium">{day}</div>
              <div className="text-lg font-bold">{dateNum}</div>
              <div className="text-xs">{countLabel}</div>
            </button>
          ))}
          <button
            onClick={() => setWeekOffset(weekOffset + 1)}
            className="flex-shrink-0 p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
          >
            <ChevronRight size={20} className="text-gray-600" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6 mb-8">
          <StatCard 
            title="Total Appointments" 
            value={stats.total} 
            icon={CalendarDays} 
          />
          <StatCard 
            title="Pending" 
            value={stats.pending} 
            icon={Clock} 
          />
          <StatCard 
            title="Confirmed" 
            value={stats.confirmed} 
            icon={CheckCircle} 
          />
          <StatCard 
            title="Completed" 
            value={stats.completed} 
            icon={User} 
          />
          <StatCard 
            title="Cancelled" 
            value={stats.cancelled} 
            icon={Ban} 
          />
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6">
            {selectedDate === new Date().toISOString().split('T')[0]
              ? "Today's Timeline"
              : `Timeline for ${formatDate(selectedDate)}`}
          </h3>

          {dayAppointments.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments for this day"
              description="You have no appointments scheduled for the selected date"
            />
          ) : (
            <div className="max-h-[60vh] overflow-y-auto space-y-4 pr-2">
              {dayAppointments.map(apt => (
                <div key={apt.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {getInitials(apt.patientName)}
                      </span>
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3 mb-1">
                      <p className="font-medium text-gray-900">{apt.patientName}</p>
                      <StatusBadge status={apt.status} />
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-600 mb-1">
                      <span className="flex items-center">
                        <Clock size={14} className="mr-1" />
                        {apt.slotStart} - {apt.slotEnd}
                      </span>
                      <span>{apt.reason && apt.reason !== 'Booked online' ? apt.reason : 'Booked online'}</span>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      {apt.patientPhone && (
                        <span className="flex items-center">
                          <Phone size={12} className="mr-1" />
                          {apt.patientPhone}
                        </span>
                      )}
                      {apt.patientEmail && (
                        <span className="flex items-center">
                          <Mail size={12} className="mr-1" />
                          {apt.patientEmail}
                        </span>
                      )}
                      {!apt.patientPhone && !apt.patientEmail && <span>—</span>}
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    {apt.status === 'Pending' && (
                      <>
                        <Button 
                          variant="primary" 
                          size="sm"
                          onClick={() => updateStatus(apt.id, 'Confirmed')}
                        >
                          Confirm
                        </Button>
                        <Button 
                          variant="cancel" 
                          size="sm"
                          onClick={() => updateStatus(apt.id, 'Cancelled')}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                    {apt.status === 'Confirmed' && (
                      <>
                        <Button 
                          variant="primary" 
                          size="sm"
                          onClick={() => updateStatus(apt.id, 'Completed')}
                          disabled={isFutureDate(apt.date)}
                        >
                          Complete
                        </Button>
                        <Button 
                          variant="cancel" 
                          size="sm"
                          onClick={() => updateStatus(apt.id, 'Cancelled')}
                        >
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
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

export default DoctorDashboard
