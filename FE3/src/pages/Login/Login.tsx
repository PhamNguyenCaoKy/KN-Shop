import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import RegisterIllustration from '@/components/RegisterIllustration/RegisterIllustration'
import './Login.css'

interface LoginForm {
  username: string
  password: string
}

interface ValidationErrors {
  username?: string
  password?: string
}

const Login: React.FC = () => {
  const { setUser } = useAuth()
  const [formData, setFormData] = useState<LoginForm>({
    username: '',
    password: ''
  })

  const [errors, setErrors] = useState<ValidationErrors>({})
  const [loading, setLoading] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {}

    if (!formData.username.trim()) {
      newErrors.username = 'Tên đăng nhập là bắt buộc'
    }

    if (!formData.password) {
      newErrors.password = 'Mật khẩu là bắt buộc'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    
    if (errors[name as keyof ValidationErrors]) {
      setErrors(prev => ({
        ...prev,
        [name]: undefined
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (response.ok) {
        // Check if user is admin
        if (data.user.isAdmin) {
          // Set user in context and redirect to admin dashboard
          setUser(data.user)
          window.location.href = '/admin'
        } else {
          // For regular users, fetch profile and redirect to home
          try {
            const profileResponse = await fetch('http://localhost:5000/api/user/profile', {
              credentials: 'include'
            })
            
            if (profileResponse.ok) {
              const profileData = await profileResponse.json()
              setUser(profileData)
              // Redirect to home page
              window.location.href = '/'
            } else {
              // If profile fetch fails, still redirect to home
              window.location.href = '/'
            }
          } catch (profileError) {
            console.error('Error fetching profile:', profileError)
            // If profile fetch fails, still redirect to home
            window.location.href = '/'
          }
        }
      } else {
        setErrors({ username: data.message || 'Tên đăng nhập hoặc mật khẩu không đúng' })
      }
    } catch (error) {
      setErrors({ username: 'Không thể kết nối đến server' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-illustration-section">
          <RegisterIllustration />
        </div>
        
        <div className="login-form-section">
          <div className="login-form-container">
            <h1 className="login-title">Đăng nhập</h1>
            <p className="login-description">
              Chào mừng bạn quay trở lại KM Shop
            </p>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="form-group">
                <div className="input-container">
                  <div className="input-icon">👤</div>
                  <input
                    type="text"
                    name="username"
                    placeholder="Tên đăng nhập"
                    value={formData.username}
                    onChange={handleInputChange}
                    className={errors.username ? 'error' : ''}
                  />
                </div>
                {errors.username && <span className="error-message">{errors.username}</span>}
              </div>

              <div className="form-group">
                <div className="input-container">
                  <div className="input-icon">🔒</div>
                  <input
                    type="password"
                    name="password"
                    placeholder="Mật khẩu"
                    value={formData.password}
                    onChange={handleInputChange}
                    className={errors.password ? 'error' : ''}
                  />
                </div>
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <button 
                type="submit" 
                className="login-button"
                disabled={loading}
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                <span className="button-arrow">→</span>
              </button>
            </form>

            <p className="login-link">
              Chưa có tài khoản? <Link to="/register" className="login-link-text">Đăng ký ngay</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
