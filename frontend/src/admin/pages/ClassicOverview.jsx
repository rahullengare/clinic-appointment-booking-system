import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../../shared/context/UserContext'
import { getDoctors, getClinicAppointments } from '../../services/store'
import { doctors as seedDoctors, appointments as seedAppointments } from '../../services/mockData'
import Sidebar from '../../shared/components/Sidebar'
import PageHeader from '../../shared/components/PageHeader'
import StatCard from '../../shared/components/StatCard'
import StatusBadge from '../../shared/components/StatusBadge'
import EmptyState from '../../shared/components/EmptyState'
import Modal from '../../shared/components/Modal'
import Toast from '../../shared/components/Toast'
import Button from '../../shared/components/Button'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { 
  Users, 
  Calendar, 
  IndianRupee,
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  CalendarDays,
  FileText
} from 'lucide-react'

const USE_API = import.meta.env.VITE_USE_API === 'true'

const COLORS = {
  Pending: '#F59E0B',
  Confirmed: '#3B82F6',
  Completed: '#10B981',
  Cancelled: '#EF4444'
}

function AdminDashboard() {
  const navigate = useNavigate()
  const { user } = useUser()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false)
  const [resetModalOpen, setResetModalOpen] = useState(false)
  const [doctorToDelete, setDoctorToDelete] = useState(null)
  const [doctorToEdit, setDoctorToEdit] = useState(null)
  const [doctorSearchTerm, setDoctorSearchTerm] = useState('')
  const [doctorPage, setDoctorPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [appointmentPage, setAppointmentPage] = useState(1)
  const [doctorsList, setDoctorsList] = useState(() => getDoctors())
  const [appointmentsList, setAppointmentsList] = useState(() => getClinicAppointments())
  const [formErrors, setFormErrors] = useState({})

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/admin/login')
    }
  }, [user, navigate])

  useEffect(() => {
    setDoctorsList(getDoctors())
  }, [])

  useEffect(() => {
    localStorage.setItem('clinicDataVersion', 'v4')
    localStorage.setItem('clinicAppointments', JSON.stringify(appointmentsList))
  }, [appointmentsList])

  useEffect(() => {
    setDoctorPage(1)
  }, [doctorSearchTerm])

  useEffect(() => {
    setAppointmentPage(1)
  }, [searchTerm, statusFilter])

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  const formatDoctorName = (name) => {
    if (!name || typeof name !== 'string') return 'Unknown doctor'
    if (name.startsWith('Dr. ')) return name
    if (name.startsWith('Dr.')) return name
    return `Dr. ${name}`
  }

  const adminStats = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0]
    const todayAppointments = appointmentsList.filter(apt => apt.date === todayStr).length
    const completedAppointments = appointmentsList.filter(apt => apt.status === 'Completed')
    const totalRevenue = completedAppointments.reduce((sum, apt) => {
      const doctor = doctorsList.find(d => d.id === apt.doctorId)
      return sum + (doctor ? doctor.fee : 0)
    }, 0)
    return {
      totalDoctors: doctorsList.length,
      totalAppointments: appointmentsList.length,
      todayAppointments,
      totalRevenue,
      pendingAppointments: appointmentsList.filter(apt => apt.status === 'Pending').length,
      confirmedAppointments: appointmentsList.filter(apt => apt.status === 'Confirmed').length,
      completedAppointments: appointmentsList.filter(apt => apt.status === 'Completed').length,
      cancelledAppointments: appointmentsList.filter(apt => apt.status === 'Cancelled').length
    }
  }, [doctorsList, appointmentsList])

  const pieData = [
    { name: 'Pending', value: adminStats.pendingAppointments, color: COLORS.Pending },
    { name: 'Confirmed', value: adminStats.confirmedAppointments, color: COLORS.Confirmed },
    { name: 'Completed', value: adminStats.completedAppointments, color: COLORS.Completed },
    { name: 'Cancelled', value: adminStats.cancelledAppointments, color: COLORS.Cancelled }
  ]

  const barData = useMemo(() => {
    return doctorsList
      .map(doctor => ({
        name: formatDoctorName(doctor.name).replace('Dr. ', ''),
        fullName: formatDoctorName(doctor.name),
        appointments: appointmentsList.filter(apt => apt.doctorId === doctor.id).length
      }))
      .sort((a, b) => b.appointments - a.appointments)
  }, [doctorsList, appointmentsList])

  const filteredDoctors = useMemo(() => {
    return doctorsList.filter(doctor =>
      doctor.name.toLowerCase().includes(doctorSearchTerm.toLowerCase()) ||
      doctor.specialization.toLowerCase().includes(doctorSearchTerm.toLowerCase())
    )
  }, [doctorsList, doctorSearchTerm])

  const filteredAppointments = useMemo(() => {
    return appointmentsList.filter(apt => {
      const matchesSearch = apt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doctorsList.find(d => d.id === apt.doctorId)?.name.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus = statusFilter === 'All' || apt.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [searchTerm, statusFilter, appointmentsList, doctorsList])

  const paginatedDoctors = useMemo(() => {
    const start = (doctorPage - 1) * 6
    return filteredDoctors.slice(start, start + 6)
  }, [filteredDoctors, doctorPage])

  const paginatedAppointments = useMemo(() => {
    const start = (appointmentPage - 1) * 6
    return filteredAppointments.slice(start, start + 6)
  }, [filteredAppointments, appointmentPage])

  if (!user || user.role !== 'admin') return null

  const getInitials = (name) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase()
  }

  const capitalizeWords = (str) => {
    return str.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
  };

  const handleAddDoctor = (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const errors = {}

    const name = formData.get('name')
    const specialization = formData.get('specialization')
    const experienceYears = formData.get('experienceYears')
    const fee = formData.get('fee')
    const bio = formData.get('bio')

    if (!name || name.trim() === '') {
      errors.name = 'Name is required'
    }
    if (!specialization || specialization.trim() === '') {
      errors.specialization = 'Specialization is required'
    }
    if (!experienceYears || experienceYears < 0) {
      errors.experienceYears = 'Valid experience is required'
    }
    if (!fee || fee < 0) {
      errors.fee = 'Valid fee is required'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    const newDoctor = {
      id: doctorsList.length + 1,
      name: capitalizeWords(name.trim()),
      specialization: capitalizeWords(specialization.trim()),
      experienceYears: parseInt(experienceYears),
      fee: parseInt(fee),
      bio: bio?.trim() || '',
      weeklyAvailability: [
        { day: 'Monday', start: '09:00', end: '17:00', slotMinutes: 30 }
      ]
    }
    setDoctorsList([...doctorsList, newDoctor])
    setIsModalOpen(false)
    setFormErrors({})
    e.target.reset()
  }

  const handleEditDoctor = (e) => {
    e.preventDefault()
    const formData = new FormData(e.target)
    const errors = {}

    const name = formData.get('name')
    const specialization = formData.get('specialization')
    const experienceYears = formData.get('experienceYears')
    const fee = formData.get('fee')
    const bio = formData.get('bio')

    if (!name || name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters'
    }
    if (!specialization || specialization.trim().length < 2) {
      errors.specialization = 'Specialization is required'
    }
    if (!experienceYears || isNaN(experienceYears) || experienceYears < 0) {
      errors.experienceYears = 'Valid experience is required'
    }
    if (!fee || isNaN(fee) || fee < 0) {
      errors.fee = 'Valid fee is required'
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setDoctorsList(doctorsList.map(d =>
      d.id === doctorToEdit.id
        ? {
            ...d,
            name: capitalizeWords(name.trim()),
            specialization: capitalizeWords(specialization.trim()),
            experienceYears: parseInt(experienceYears),
            fee: parseInt(fee),
            bio: bio?.trim() || ''
          }
        : d
    ))
    setEditModalOpen(false)
    setFormErrors({})
    setDoctorToEdit(null)
    setToast({ message: `${formatDoctorName(name.trim())} updated successfully`, type: 'success' })
  }

  const [toast, setToast] = useState(null)

  const handleDeleteDoctor = (id) => {
    const doctor = doctorsList.find(d => d.id === id)
    setDoctorToDelete(doctor)
    setDeleteModalOpen(true)
  }

  const confirmDelete = () => {
    setDoctorsList(doctorsList.filter(d => d.id !== doctorToDelete.id))
    setAppointmentsList(appointmentsList.filter(apt => apt.doctorId !== doctorToDelete.id))
    setDeleteModalOpen(false)
    setDoctorToDelete(null)
    setToast({ message: `${formatDoctorName(doctorToDelete.name)} deleted successfully`, type: 'success' })
  }

  const getDoctorAppointmentCount = (doctorId) => {
    return appointmentsList.filter(apt => apt.doctorId === doctorId).length
  }

  const handleResetData = () => {
    localStorage.removeItem('clinicDoctors')
    localStorage.removeItem('clinicAppointments')
    localStorage.removeItem('clinicAvailability')
    localStorage.removeItem('clinicDataVersion')
    localStorage.removeItem('mc_profile_requests')
    localStorage.removeItem('mc_doctors')
    localStorage.removeItem('mc_reviews')
    localStorage.removeItem('mc_users')
    setDoctorsList(seedDoctors)
    setAppointmentsList(seedAppointments)
    setResetModalOpen(false)
    setToast({ message: 'Demo data reset successfully', type: 'success' })
    window.location.reload()
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      
      <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
        <div className="flex items-center justify-between mb-6">
          <PageHeader 
            title="Admin Dashboard" 
            subtitle="Overview of clinic operations"
          />
          {!USE_API && (
            <Button variant="outline" onClick={() => setResetModalOpen(true)}>
              Reset Demo Data
            </Button>
          )}
        </div>
        
        <p className="text-sm text-gray-500 mb-6">{today}</p>

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <StatCard
            title="Total Doctors"
            value={doctorsList.length}
            icon={Users}
            caption="Across all specializations"
          />
          <StatCard
            title="Total Appointments"
            value={adminStats.totalAppointments}
            icon={Calendar}
            caption="All time"
          />
          <StatCard
            title="Today's Appointments"
            value={adminStats.todayAppointments}
            icon={CalendarDays}
            caption="Scheduled for today"
          />
          <StatCard
            title="Total Revenue"
            value={`₹${adminStats.totalRevenue.toLocaleString()}`}
            icon={IndianRupee}
            caption="Completed only"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointment Status</h3>
            <div className="outline-none relative">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip position={{ x: 0, y: 0 }} contentStyle={{ transform: 'translateX(100px)' }} />
                </PieChart>
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-900">{adminStats.totalAppointments}</div>
                    <div className="text-xs text-gray-500">Total</div>
                  </div>
                </div>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-4 mt-4">
                {pieData.map((entry) => (
                  <div key={entry.name} className="flex items-center space-x-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                    <span className="text-sm text-gray-600">{entry.name} {entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Appointments per Doctor</h3>
            <div className="outline-none">
              <ResponsiveContainer width="100%" height={Math.max(260, doctorsList.length * 36)}>
                <BarChart data={barData} layout="vertical">
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={110} />
                  <Tooltip cursor={{ fill: 'transparent' }} />
                  <Bar dataKey="appointments" fill="#2563EB" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Doctors</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search doctors..."
                  value={doctorSearchTerm}
                  onChange={(e) => setDoctorSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <Button variant="primary" icon={Plus} onClick={() => setIsModalOpen(true)}>
                Add Doctor
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-white z-10">
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Doctor</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Specialization</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Experience</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Fee</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Appointments</th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedDoctors.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-gray-500">
                      No doctors found
                    </td>
                  </tr>
                ) : paginatedDoctors.map(doctor => (
                  <tr key={doctor.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-semibold text-sm">
                            {getInitials(doctor.name)}
                          </span>
                        </div>
                        <span className="font-medium text-gray-900">{formatDoctorName(doctor.name)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{doctor.specialization}</td>
                    <td className="py-3 px-4 text-gray-600">{doctor.experienceYears} years</td>
                    <td className="py-3 px-4 text-gray-900 font-medium">₹{doctor.fee}</td>
                    <td className="py-3 px-4 text-gray-600">{appointmentsList.filter(apt => apt.doctorId === doctor.id).length}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Available
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end space-x-2">
                        <Button
                          variant="ghost"
                          icon={Edit2}
                          className="p-2"
                          onClick={() => {
                            setDoctorToEdit(doctor)
                            setEditModalOpen(true)
                          }}
                        />
                        <Button
                          variant="ghost"
                          icon={Trash2}
                          className="p-2 text-red-600 hover:bg-red-50"
                          onClick={() => handleDeleteDoctor(doctor.id)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredDoctors.length > 6 && (
            <div className="flex items-center justify-between mt-4">
              <span className="text-sm text-gray-500">
                Showing {((doctorPage - 1) * 6) + 1}-{Math.min(doctorPage * 6, filteredDoctors.length)} of {filteredDoctors.length}
              </span>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDoctorPage(doctorPage - 1)}
                  disabled={doctorPage === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDoctorPage(doctorPage + 1)}
                  disabled={doctorPage * 6 >= filteredDoctors.length}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Appointments</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments found"
              description="Try adjusting your search or filter criteria"
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-white z-10">
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Patient</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Doctor</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Date</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Time</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedAppointments.map(apt => {
                      const doctor = doctorsList.find(d => d.id === apt.doctorId)
                      return (
                        <tr key={apt.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-4 font-medium text-gray-900">{apt.patientName}</td>
                          <td className="py-3 px-4 text-gray-600">{formatDoctorName(doctor?.name) || 'Unknown doctor'}</td>
                          <td className="py-3 px-4 text-gray-600">{formatDate(apt.date)}</td>
                          <td className="py-3 px-4 text-gray-600">{apt.slotStart} - {apt.slotEnd}</td>
                          <td className="py-3 px-4">
                            <StatusBadge status={apt.status} />
                          </td>
                          <td className="py-3 px-4 text-gray-600">{apt.reason}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {filteredAppointments.length > 6 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-gray-500">
                    Showing {((appointmentPage - 1) * 6) + 1}-{Math.min(appointmentPage * 6, filteredAppointments.length)} of {filteredAppointments.length}
                  </span>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAppointmentPage(appointmentPage - 1)}
                      disabled={appointmentPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAppointmentPage(appointmentPage + 1)}
                      disabled={appointmentPage * 6 >= filteredAppointments.length}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add New Doctor">
        <form onSubmit={handleAddDoctor} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              name="name"
              type="text"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Dr. John Doe"
              onChange={(e) => {
                if (e.target.value.trim().length >= 2) {
                  setFormErrors(prev => ({ ...prev, name: undefined }))
                }
              }}
            />
            {formErrors.name && <p className="text-red-600 text-sm mt-1">{formErrors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
            <input
              name="specialization"
              type="text"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Cardiologist"
              onChange={(e) => {
                if (e.target.value.trim().length >= 2) {
                  setFormErrors(prev => ({ ...prev, specialization: undefined }))
                }
              }}
            />
            {formErrors.specialization && <p className="text-red-600 text-sm mt-1">{formErrors.specialization}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Experience (Years)</label>
              <input
                name="experienceYears"
                type="number"
                min="0"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="10"
                onChange={(e) => {
                  if (e.target.value >= 0) {
                    setFormErrors(prev => ({ ...prev, experienceYears: undefined }))
                  }
                }}
              />
              {formErrors.experienceYears && <p className="text-red-600 text-sm mt-1">{formErrors.experienceYears}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fee (₹)</label>
              <input
                name="fee"
                type="number"
                min="0"
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="1500"
                onChange={(e) => {
                  if (e.target.value >= 0) {
                    setFormErrors(prev => ({ ...prev, fee: undefined }))
                  }
                }}
              />
              {formErrors.fee && <p className="text-red-600 text-sm mt-1">{formErrors.fee}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bio (Optional)</label>
            <textarea
              name="bio"
              rows="3"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Brief description of the doctor..."
            />
          </div>
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="cancel" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Add Doctor
            </Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={editModalOpen} onClose={() => setEditModalOpen(false)} title="Edit Doctor">
        <form onSubmit={handleEditDoctor}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                name="name"
                type="text"
                defaultValue={doctorToEdit?.name}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Dr. Name"
                onChange={(e) => {
                  if (e.target.value.trim().length >= 2) {
                    setFormErrors(prev => ({ ...prev, name: undefined }))
                  }
                }}
              />
              {formErrors.name && <p className="text-red-600 text-sm mt-1">{formErrors.name}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Specialization</label>
              <input
                name="specialization"
                type="text"
                defaultValue={doctorToEdit?.specialization}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Cardiologist"
                onChange={(e) => {
                  if (e.target.value.trim().length >= 2) {
                    setFormErrors(prev => ({ ...prev, specialization: undefined }))
                  }
                }}
              />
              {formErrors.specialization && <p className="text-red-600 text-sm mt-1">{formErrors.specialization}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Experience (Years)</label>
                <input
                  name="experienceYears"
                  type="number"
                  min="0"
                  defaultValue={doctorToEdit?.experienceYears}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="10"
                  onChange={(e) => {
                    if (e.target.value >= 0) {
                      setFormErrors(prev => ({ ...prev, experienceYears: undefined }))
                    }
                  }}
                />
                {formErrors.experienceYears && <p className="text-red-600 text-sm mt-1">{formErrors.experienceYears}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fee (₹)</label>
                <input
                  name="fee"
                  type="number"
                  min="0"
                  defaultValue={doctorToEdit?.fee}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="1500"
                  onChange={(e) => {
                    if (e.target.value >= 0) {
                      setFormErrors(prev => ({ ...prev, fee: undefined }))
                    }
                  }}
                />
                {formErrors.fee && <p className="text-red-600 text-sm mt-1">{formErrors.fee}</p>}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio (Optional)</label>
              <textarea
                name="bio"
                rows="3"
                defaultValue={doctorToEdit?.bio}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Brief description of the doctor..."
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <Button variant="cancel" onClick={() => setEditModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Save Changes
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Confirm Delete">
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to delete <span className="font-semibold text-gray-900">{formatDoctorName(doctorToDelete?.name)}</span>? This action cannot be undone.
          </p>
          {doctorToDelete && getDoctorAppointmentCount(doctorToDelete.id) > 0 && (
            <p className="text-amber-600 text-sm">
              This doctor has {getDoctorAppointmentCount(doctorToDelete.id)} appointment(s). They will be removed too.
            </p>
          )}
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="cancel" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={resetModalOpen} onClose={() => setResetModalOpen(false)} title="Reset Demo Data">
        <div className="space-y-4">
          <p className="text-gray-600">
            Are you sure you want to reset all data to the original demo data? This will clear all your changes and cannot be undone.
          </p>
          <div className="flex justify-end space-x-3 pt-4">
            <Button variant="cancel" onClick={() => setResetModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleResetData}>
              Reset
            </Button>
          </div>
        </div>
      </Modal>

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

export default AdminDashboard
