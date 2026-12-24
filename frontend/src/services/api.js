const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const API_URL = BASE_URL.endsWith('/api') ? BASE_URL : `${BASE_URL}/api`

const getToken = () => localStorage.getItem('auth_token')

const api = async (endpoint, options = {}) => {
  const token = getToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers
    })

    // Check if response is JSON before parsing
    const contentType = response.headers.get('content-type')
    const isJson = contentType && contentType.includes('application/json')
    
    let data
    if (isJson) {
      data = await response.json()
    } else {
      // For non-JSON responses (like HTML 404), return error with status
      if (!response.ok) {
        return { error: `Server route not found (${response.status})` }
      }
      data = null
    }

    if (!response.ok) {
      return { error: data?.message || 'Request failed' }
    }

    return { data }
  } catch (error) {
    return { error: error.message || 'Network error' }
  }
}

export const apiPost = (endpoint, body) => api(endpoint, {
  method: 'POST',
  body: JSON.stringify(body)
})

export const apiGet = (endpoint) => api(endpoint, { method: 'GET' })

export const apiPatch = (endpoint, body) => api(endpoint, {
  method: 'PATCH',
  body: JSON.stringify(body)
})

export const apiPut = (endpoint, body) => api(endpoint, {
  method: 'PUT',
  body: JSON.stringify(body)
})

export const apiDelete = (endpoint) => api(endpoint, { method: 'DELETE' })

export const setToken = (token) => {
  if (token) {
    localStorage.setItem('auth_token', token)
  } else {
    localStorage.removeItem('auth_token')
  }
}

export default api
