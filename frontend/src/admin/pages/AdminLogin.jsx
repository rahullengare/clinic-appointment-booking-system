import { useState, useRef } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Shield, User } from 'lucide-react'
import { useUser } from '../../shared/context/UserContext'
import { loginAdmin, getUsers } from '../../services/store'

export default function AdminLogin() {
  const { login } = useUser()
  const navigate = useNavigate()
  const [f, setF] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const submitButtonRef = useRef(null)
  
  const adminAccount = getUsers().find(u => u.role === 'admin' && u.email === 'admin@medicare.in')
  
  const fillDemoAccount = (email, password) => {
    setError('')
    setF({ email, password })
    setTimeout(() => submitButtonRef.current?.focus(), 0)
  }
  
  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const r = await loginAdmin(f.email, f.password)
      if (!r.ok) {
        setError(r.error)
        return
      }
      login(r.user)
      navigate('/admin/dashboard')
    } catch (err) {
      setError('Cannot reach the server. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }
  const inp = 'w-full mt-1 px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500'
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <form onSubmit={submit} className="bg-white border border-gray-200 rounded-2xl p-8 w-full max-w-md space-y-4">
        <div className="flex items-center gap-2 text-blue-700"><Shield size={24} /><h1 className="text-xl font-bold">MediCare+ Admin</h1></div>
        {error && <p role="alert" className="text-red-700 text-sm">{error}</p>}
        <label className="block text-sm font-medium text-gray-700">Email<input type="email" required className={inp} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label className="block text-sm font-medium text-gray-700">Password<input type="password" required className={inp} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <button ref={submitButtonRef} disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg">{loading ? 'Signing in...' : 'Login as admin'}</button>
        <p className="text-xs text-gray-500 font-medium text-center" style={{ marginTop: '1rem' }}>Click an account to fill the form</p>
        {adminAccount && (
          <button
            type="button"
            onClick={() => fillDemoAccount(adminAccount.email, adminAccount.password)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              border: '1px solid #e5e7eb',
              borderRadius: '0.5rem',
              backgroundColor: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              fontSize: '0.875rem',
              color: '#374151',
              transition: 'all 0.2s',
              textAlign: 'left'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f9fafb'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
          >
            <User size={18} style={{ color: '#6b7280', flexShrink: 0 }} />
            <span style={{ fontWeight: '500', flexShrink: 0 }}>Admin</span>
            <span style={{ color: '#9ca3af' }}>—</span>
            <span style={{ wordBreak: 'break-word' }}>{adminAccount.email} / {adminAccount.password}</span>
          </button>
        )}
        <Link to="/" className="text-sm text-blue-700 underline">Back to website</Link>
      </form>
    </div>
  )
}
