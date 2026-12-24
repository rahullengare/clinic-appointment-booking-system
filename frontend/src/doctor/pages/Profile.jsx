import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { findDoctor, getDoctorProfileRequest, addProfileRequest, cancelProfileRequest, fetchDoctorProfile } from '../../services/store'
import { useUser } from '../../shared/context/UserContext'
import { useToast } from '../../shared/components/ToastProvider'
import Sidebar from '../../shared/components/Sidebar'
import PageHeader from '../../shared/components/PageHeader'
import { Stethoscope, User, Mail, Phone, MapPin, Calendar, Edit2, X, Check, AlertCircle, Loader2 } from 'lucide-react'

function DoctorProfile() {
  const navigate = useNavigate()
  const { user } = useUser()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentDoctor, setCurrentDoctor] = useState(null)
  const [isEditing, setIsEditing] = useState(false)
  const [profileRequest, setProfileRequest] = useState(null)
  const [showApprovedNote, setShowApprovedNote] = useState(false)
  
  const [formData, setFormData] = useState({
    name: '',
    specialization: '',
    hospitalName: '',
    experienceYears: '',
    fee: '',
    receptionPhone: '',
    bio: ''
  })
  
  const [errors, setErrors] = useState({})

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
        return
      }
      setCurrentDoctor(result.doctor)
      const request = getDoctorProfileRequest(result.doctor?.id)
      setProfileRequest(request)
      
      const baseValues = {
        name: result.doctor?.name || '',
        specialization: result.doctor?.specialization || '',
        hospitalName: result.doctor?.hospitalName || '',
        experienceYears: result.doctor?.experienceYears || '',
        fee: result.doctor?.fee || '',
        receptionPhone: result.doctor?.receptionPhone || '',
        bio: result.doctor?.bio || ''
      }
      
      if (request && request.status === 'Pending' && request.changes) {
        setFormData({ ...baseValues, ...request.changes })
      } else {
        setFormData(baseValues)
      }
      
      if (request && request.status === 'Approved' && !showApprovedNote) {
        setShowApprovedNote(true)
        setTimeout(() => setShowApprovedNote(false), 4000)
      }
    } catch (err) {
      setError('Cannot reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  if (!user || user.role !== 'doctor') return null

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="doctor" />
        <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
          <PageHeader 
            title="My Profile"
            subtitle="View and manage your doctor profile"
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
            title="My Profile"
            subtitle="View and manage your doctor profile"
          />
          <EmptyState 
            icon={User}
            title="Error loading profile"
            description={error}
          />
        </main>
      </div>
    )
  }

  if (!currentDoctor) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar userRole="doctor" />
        <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
          <PageHeader 
            title="My Profile"
            subtitle="View and manage your doctor profile"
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

  const normalizePhone = (phone) => {
    if (!phone) return ''
    // Remove spaces, dashes, brackets, and leading +91 or 91
    const cleaned = phone.replace(/[\s\-\(\)]/g, '').replace(/^(\+?91)?/, '')
    return cleaned
  }

  const formatPhone = (phone) => {
    if (!phone) return ''
    const normalized = normalizePhone(phone)
    if (normalized.length !== 10) return phone // Return as-is if invalid
    return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`
  }

  const validateField = (name, value) => {
    let error = ''
    switch (name) {
      case 'name':
        if (!value.trim()) error = 'Name is required'
        break
      case 'specialization':
        if (!value.trim()) error = 'Specialization is required'
        break
      case 'hospitalName':
        if (!value.trim()) error = 'Hospital name is required'
        break
      case 'experienceYears':
        const exp = Number(value)
        if (value === '' || isNaN(exp)) error = 'Experience must be a number'
        else if (exp < 0 || exp > 60) error = 'Experience must be between 0 and 60'
        break
      case 'fee':
        const fee = Number(value)
        if (value === '' || isNaN(fee)) error = 'Fee must be a number'
        else if (fee <= 0) error = 'Fee must be greater than 0'
        break
      case 'receptionPhone':
        if (value) {
          const normalized = normalizePhone(value)
          if (!/^\d{10}$/.test(normalized)) error = 'Phone must be 10 digits'
        }
        break
      case 'bio':
        if (value.length > 300) error = 'Bio must be 300 characters or less'
        break
      default:
        break
    }
    setErrors(prev => ({ ...prev, [name]: error }))
    return !error
  }

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }))
    validateField(name, value)
  }

  const handleEdit = () => {
    setIsEditing(true)
    setErrors({})
  }

  const handleCancel = () => {
    setIsEditing(false)
    const request = getDoctorProfileRequest(currentDoctor?.id)
    if (currentDoctor) {
      const baseValues = {
        name: currentDoctor.name || '',
        specialization: currentDoctor.specialization || '',
        hospitalName: currentDoctor.hospitalName || '',
        experienceYears: currentDoctor.experienceYears || '',
        fee: currentDoctor.fee || '',
        receptionPhone: currentDoctor.receptionPhone || '',
        bio: currentDoctor.bio || ''
      }
      
      if (request && request.status === 'Pending' && request.changes) {
        setFormData({
          ...baseValues,
          ...request.changes
        })
      } else {
        setFormData(baseValues)
      }
    }
    setErrors({})
  }

  const handleSave = () => {
    const fields = ['name', 'specialization', 'hospitalName', 'experienceYears', 'fee', 'receptionPhone', 'bio']
    let isValid = true
    fields.forEach(field => {
      if (!validateField(field, formData[field])) {
        isValid = false
      }
    })

    if (!isValid) {
      showToast('Please fix the errors before saving', 'error')
      return
    }

    // Find changed fields (compare against live doctor values, handle type conversion)
    const changes = {}
    const compareValues = (oldVal, newVal) => {
      const oldStr = typeof oldVal === 'number' ? String(oldVal).trim() : (oldVal || '').trim()
      const newStr = typeof newVal === 'number' ? String(newVal).trim() : (newVal || '').trim()
      return oldStr !== newStr
    }
    
    if (compareValues(currentDoctor?.name, formData.name)) changes.name = formData.name
    if (compareValues(currentDoctor?.specialization, formData.specialization)) changes.specialization = formData.specialization
    if (compareValues(currentDoctor?.hospitalName, formData.hospitalName)) changes.hospitalName = formData.hospitalName
    if (compareValues(currentDoctor?.experienceYears, formData.experienceYears)) changes.experienceYears = Number(formData.experienceYears)
    if (compareValues(currentDoctor?.fee, formData.fee)) changes.fee = Number(formData.fee)
    if (compareValues(currentDoctor?.receptionPhone, formData.receptionPhone)) changes.receptionPhone = formatPhone(formData.receptionPhone)
    if (compareValues(currentDoctor?.bio, formData.bio)) changes.bio = formData.bio

    if (Object.keys(changes).length === 0) {
      showToast('No changes to save', 'warning')
      setIsEditing(false)
      return
    }

    const result = addProfileRequest(user?.doctorId || user?.id, changes)
    if (result) {
      showToast('Profile change sent for admin approval', 'success')
      setProfileRequest(result)
      setIsEditing(false)
    } else {
      showToast('Failed to submit profile change', 'error')
    }
  }

  const handleCancelRequest = () => {
    if (profileRequest) {
      cancelProfileRequest(profileRequest.id)
      setProfileRequest(null)
      showToast('Profile change request cancelled', 'success')
    }
  }

  const handleDismiss = () => {
    setProfileRequest(null)
  }

  const getChangeLabel = (key) => {
    const labels = {
      name: 'Name',
      specialization: 'Specialization',
      hospitalName: 'Hospital Name',
      experienceYears: 'Experience',
      fee: 'Consultation Fee',
      receptionPhone: 'Phone',
      bio: 'Bio'
    }
    return labels[key] || key
  }

  const formatChangeValue = (key, value) => {
    if (key === 'fee') return `₹${value}`
    if (key === 'experienceYears') return `${value} years`
    return value
  }

  const renderField = (key, label, icon, type = 'text') => {
    const value = formData[key]
    const error = errors[key]
    // In read-only mode, always use live doctor values
    const displayValue = isEditing ? value : currentDoctor?.[key]
    const formattedDisplayValue = key === 'experienceYears' ? `${displayValue} years` : key === 'fee' ? `₹${displayValue}` : key === 'receptionPhone' ? formatPhone(displayValue) : displayValue

    if (isEditing) {
      return (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
          <div className="relative">
            {icon && <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">{icon}</span>}
            <input
              type={type}
              value={value}
              onChange={(e) => handleInputChange(key, e.target.value)}
              className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${error ? 'border-red-500' : 'border-gray-300'}`}
              placeholder={label}
            />
          </div>
          {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        </div>
      )
    }

    return (
      <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
        {icon && <span className="text-gray-400">{icon}</span>}
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-sm font-medium text-gray-900">{formattedDisplayValue || '—'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar userRole="doctor" />
      
      <main className="flex-1 p-6 pt-20 lg:pt-6 lg:p-8 mc-page-wrapper">
        <PageHeader 
          title="My Profile"
          subtitle="View and manage your doctor profile"
        />

        <div className="max-w-3xl">
          {showApprovedNote && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-center space-x-3">
              <Check className="text-green-600" size={20} />
              <p className="text-green-800">Profile updated successfully</p>
            </div>
          )}

          {profileRequest && profileRequest.status === 'Pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="text-amber-600" size={20} />
                  <span className="font-medium text-amber-800">Pending admin approval</span>
                </div>
                <button
                  onClick={handleCancelRequest}
                  className="text-sm text-amber-700 hover:text-amber-900 font-medium"
                >
                  Cancel request
                </button>
              </div>
              <div className="text-sm text-amber-700">
                <p className="font-medium mb-2">Requested changes:</p>
                <ul className="list-disc list-inside space-y-1">
                  {Object.entries(profileRequest.changes).map(([key, value]) => {
                    const oldValue = currentDoctor?.[key]
                    const formattedOld = formatChangeValue(key, oldValue)
                    const formattedNew = formatChangeValue(key, value)
                    return (
                      <li key={key}>
                        <span className="font-medium">{getChangeLabel(key)}:</span> {formattedOld} → {formattedNew}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          )}

          {profileRequest && profileRequest.status === 'Rejected' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <X className="text-red-600" size={20} />
                  <span className="font-medium text-red-800">Rejected</span>
                </div>
                <button
                  onClick={handleDismiss}
                  className="text-sm text-red-700 hover:text-red-900 font-medium"
                >
                  Dismiss
                </button>
              </div>
              {profileRequest.rejectionReason && (
                <p className="text-sm text-red-700">Reason: {profileRequest.rejectionReason}</p>
              )}
            </div>
          )}

          <div className="card p-6 mb-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-4">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center">
                  <User className="text-blue-600" size={32} />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">{currentDoctor?.name || 'Doctor'}</h2>
                  <p className="text-gray-600">{currentDoctor?.specialization || 'Specialization'}</p>
                </div>
              </div>
              {!isEditing && (
                <button
                  onClick={handleEdit}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Edit2 size={18} />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="space-y-4">
                {renderField('name', 'Name', <User size={20} />)}
                {renderField('specialization', 'Specialization', <Stethoscope size={20} />)}
                {renderField('hospitalName', 'Hospital/Clinic Name', <MapPin size={20} />)}
                {renderField('experienceYears', 'Experience (years)', <Calendar size={20} />, 'number')}
                {renderField('fee', 'Consultation Fee (₹)', null, 'number')}
                {renderField('receptionPhone', 'Reception Phone', <Phone size={20} />, 'tel')}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => handleInputChange('bio', e.target.value)}
                    className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${errors.bio ? 'border-red-500' : 'border-gray-300'}`}
                    rows={4}
                    placeholder="Tell patients about yourself..."
                  />
                  <div className="flex justify-between mt-1">
                    {errors.bio && <p className="text-red-500 text-xs">{errors.bio}</p>}
                    <p className="text-xs text-gray-500 ml-auto">{formData.bio.length}/300 characters</p>
                  </div>
                </div>
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={handleSave}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {renderField('name', 'Name', <User size={20} />)}
                  {renderField('specialization', 'Specialization', <Stethoscope size={20} />)}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {renderField('hospitalName', 'Hospital/Clinic', <MapPin size={20} />)}
                  {renderField('experienceYears', 'Experience', <Calendar size={20} />)}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {renderField('fee', 'Consultation Fee', null)}
                  {renderField('receptionPhone', 'Phone', <Phone size={20} />)}
                </div>
                <div className="p-4 bg-gray-50 rounded-lg mb-4">
                  <p className="text-xs text-gray-500 mb-1">Email</p>
                  <div className="flex items-center space-x-3">
                    <Mail className="text-gray-400" size={20} />
                    <p className="text-sm font-medium text-gray-900">{user?.email || '—'}</p>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">About</p>
                  <p className="text-sm text-gray-700">{currentDoctor?.bio || 'No bio available.'}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

export default DoctorProfile

