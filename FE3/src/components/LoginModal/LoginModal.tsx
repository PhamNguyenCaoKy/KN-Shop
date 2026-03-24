import React, { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import RegisterIllustration from '@/components/RegisterIllustration/RegisterIllustration'
import './LoginModal.css'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
  onSwitchToRegister: () => void
}

interface LoginForm {
  username: string
  password: string
}

interface ValidationErrors {
  username?: string
  password?: string
}

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose, onSwitchToRegister }) => {
  const { setUser } = useAuth()
  const [formData, setFormData] = useState<LoginForm>({
    username: '',
    password: ''
  })

  const [errors, setErrors] = useState<ValidationErrors>({})
  const [loading, setLoading] = useState(false)

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setFormData({ username: '', password: '' })
      setErrors({})
    }
  }, [isOpen])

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
          setUser(data.user)
          onClose()
          window.location.href = '/admin'
        } else {
          // For regular users, fetch profile
          try {
            const profileResponse = await fetch('http://localhost:5000/api/user/profile', {
              credentials: 'include'
            })
            
            if (profileResponse.ok) {
              const profileData = await profileResponse.json()
              setUser(profileData)
            }
            onClose()
            window.location.reload()
          } catch (profileError) {
            console.error('Error fetching profile:', profileError)
            onClose()
            window.location.reload()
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

  if (!isOpen) return null

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal-container" onClick={(e) => e.stopPropagation()}>
        <button className="auth-modal-close" onClick={onClose}>×</button>
        
        <div className="auth-modal-content">
          <div className="auth-illustration-section">
            <RegisterIllustration />
          </div>
          
          <div className="auth-form-section">
            <div className="auth-form-container">
              <h1 className="auth-title">Đăng nhập</h1>
              <p className="auth-description">
                Chào mừng bạn quay trở lại KM Shop
              </p>

              <form onSubmit={handleSubmit} className="auth-form">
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
                  className="auth-button"
                  disabled={loading}
                >
                  {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                  <span className="button-arrow">→</span>
                </button>
              </form>

              <p className="auth-link">
                Chưa có tài khoản? <button onClick={onSwitchToRegister} className="auth-link-button">Đăng ký ngay</button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginModal


