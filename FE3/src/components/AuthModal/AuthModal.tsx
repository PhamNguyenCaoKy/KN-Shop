import React, { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import RegisterIllustration from '@/components/RegisterIllustration/RegisterIllustration'
import './AuthModal.css'

interface AuthModalProps {
  isOpen: boolean
  mode: 'login' | 'register'
  onClose: () => void
  onSwitchMode: (mode: 'login' | 'register') => void
}

interface LoginForm {
  username: string
  password: string
}

interface RegisterForm {
  username: string
  email: string
  password: string
  fullName: string
  phoneNumber: string
  address: string
}

interface ValidationErrors {
  username?: string
  email?: string
  password?: string
  fullName?: string
  phoneNumber?: string
  address?: string
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, mode, onClose, onSwitchMode }) => {
  const { setUser } = useAuth()
  
  // Login state
  const [loginForm, setLoginForm] = useState<LoginForm>({
    username: '',
    password: ''
  })
  const [loginErrors, setLoginErrors] = useState<ValidationErrors>({})
  const [loginLoading, setLoginLoading] = useState(false)

  // Register state
  const [registerForm, setRegisterForm] = useState<RegisterForm>({
    username: '',
    email: '',
    password: '',
    fullName: '',
    phoneNumber: '',
    address: ''
  })
  const [registerErrors, setRegisterErrors] = useState<ValidationErrors>({})
  const [registerLoading, setRegisterLoading] = useState(false)
  const [registerSuccess, setRegisterSuccess] = useState(false)

  // Reset forms when modal opens or mode changes
  useEffect(() => {
    if (isOpen) {
      setLoginForm({ username: '', password: '' })
      setLoginErrors({})
      setRegisterForm({
        username: '',
        email: '',
        password: '',
        fullName: '',
        phoneNumber: '',
        address: ''
      })
      setRegisterErrors({})
      setRegisterSuccess(false)
    }
  }, [isOpen, mode])

  // Login handlers
  const validateLoginForm = (): boolean => {
    const newErrors: ValidationErrors = {}
    if (!loginForm.username.trim()) {
      newErrors.username = 'Tên đăng nhập là bắt buộc'
    }
    if (!loginForm.password) {
      newErrors.password = 'Mật khẩu là bắt buộc'
    }
    setLoginErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleLoginInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setLoginForm(prev => ({ ...prev, [name]: value }))
    if (loginErrors[name as keyof ValidationErrors]) {
      setLoginErrors(prev => ({ ...prev, [name]: undefined }))
    }
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateLoginForm()) return

    setLoginLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(loginForm)
      })

      const data = await response.json()
      if (response.ok) {
        if (data.user.isAdmin) {
          setUser(data.user)
          onClose()
          window.location.href = '/admin'
        } else {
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
        setLoginErrors({ username: data.message || 'Tên đăng nhập hoặc mật khẩu không đúng' })
      }
    } catch (error) {
      setLoginErrors({ username: 'Không thể kết nối đến server' })
    } finally {
      setLoginLoading(false)
    }
  }

  // Register handlers
  const validateRegisterForm = (): boolean => {
    const newErrors: ValidationErrors = {}
    if (!registerForm.username.trim()) {
      newErrors.username = 'Tên đăng nhập là bắt buộc'
    } else if (registerForm.username.length < 3 || registerForm.username.length > 50) {
      newErrors.username = 'Tên đăng nhập phải có từ 3-50 ký tự'
    } else if (!/^[a-zA-Z0-9]+$/.test(registerForm.username)) {
      newErrors.username = 'Tên đăng nhập chỉ được chứa chữ cái và số'
    }
    if (!registerForm.email.trim()) {
      newErrors.email = 'Email là bắt buộc'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registerForm.email)) {
      newErrors.email = 'Email không hợp lệ'
    }
    if (!registerForm.password) {
      newErrors.password = 'Mật khẩu là bắt buộc'
    } else if (registerForm.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
    }
    if (!registerForm.fullName.trim()) {
      newErrors.fullName = 'Họ và tên là bắt buộc'
    } else if (registerForm.fullName.length > 100) {
      newErrors.fullName = 'Họ và tên không được quá 100 ký tự'
    }
    if (registerForm.phoneNumber && !/^[0-9]{10,11}$/.test(registerForm.phoneNumber)) {
      newErrors.phoneNumber = 'Số điện thoại không hợp lệ'
    }
    if (registerForm.address && registerForm.address.length > 500) {
      newErrors.address = 'Địa chỉ không được quá 500 ký tự'
    }
    setRegisterErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleRegisterInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setRegisterForm(prev => ({ ...prev, [name]: value }))
    if (registerErrors[name as keyof ValidationErrors]) {
      setRegisterErrors(prev => ({ ...prev, [name]: undefined }))
    }
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateRegisterForm()) return

    setRegisterLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(registerForm)
      })

      const data = await response.json()
      if (response.ok) {
        setRegisterSuccess(true)
        setTimeout(() => {
          setRegisterSuccess(false)
          onSwitchMode('login')
        }, 2000)
      } else {
        if (data.errors) {
          setRegisterErrors(data.errors)
        } else {
          setRegisterErrors({ username: data.message || 'Có lỗi xảy ra khi đăng ký' })
        }
      }
    } catch (error) {
      setRegisterErrors({ username: 'Không thể kết nối đến server' })
    } finally {
      setRegisterLoading(false)
    }
  }

  if (!isOpen) return null

  if (mode === 'register' && registerSuccess) {
    return (
      <div className="auth-modal-overlay" onClick={onClose}>
        <div className="auth-modal-container auth-success-container" onClick={(e) => e.stopPropagation()}>
          <button className="auth-modal-close" onClick={onClose}>×</button>
          <div className="auth-success-content">
            <div className="success-icon">✓</div>
            <h2>Đăng ký thành công!</h2>
            <p>Chuyển hướng đến đăng nhập...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-modal-overlay" onClick={onClose}>
      <div className="auth-modal-container" onClick={(e) => e.stopPropagation()}>
        <button className="auth-modal-close" onClick={onClose}>×</button>
        
        <div className="auth-modal-content">
          <div className="auth-illustration-section">
            <RegisterIllustration />
          </div>
          
          <div className="auth-forms-container">
            <div className={`auth-forms-wrapper ${mode === 'register' ? 'slide-left' : 'slide-right'}`}>
              {/* Login Form */}
              <div className={`auth-form-section ${mode === 'login' ? 'active' : ''}`}>
                <div className="auth-form-container">
                  <h1 className="auth-title">Đăng nhập</h1>
                  <p className="auth-description">
                    Chào mừng bạn quay trở lại KM Shop
                  </p>

                  <form onSubmit={handleLoginSubmit} className="auth-form">
                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">👤</div>
                        <input
                          type="text"
                          name="username"
                          placeholder="Tên đăng nhập"
                          value={loginForm.username}
                          onChange={handleLoginInputChange}
                          className={loginErrors.username ? 'error' : ''}
                        />
                      </div>
                      {loginErrors.username && <span className="error-message">{loginErrors.username}</span>}
                    </div>

                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">🔒</div>
                        <input
                          type="password"
                          name="password"
                          placeholder="Mật khẩu"
                          value={loginForm.password}
                          onChange={handleLoginInputChange}
                          className={loginErrors.password ? 'error' : ''}
                        />
                      </div>
                      {loginErrors.password && <span className="error-message">{loginErrors.password}</span>}
                    </div>

                    <button 
                      type="submit" 
                      className="auth-button"
                      disabled={loginLoading}
                    >
                      {loginLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
                      <span className="button-arrow">→</span>
                    </button>
                  </form>

                  <p className="auth-link">
                    Chưa có tài khoản? <button onClick={() => onSwitchMode('register')} className="auth-link-button">Đăng ký ngay</button>
                  </p>
                </div>
              </div>

              {/* Register Form */}
              <div className={`auth-form-section register-form-section ${mode === 'register' ? 'active' : ''}`}>
                <div className="auth-form-container">
                  <h1 className="auth-title">Tạo tài khoản ngay</h1>
                  <p className="auth-description">
                    Tham gia KM Shop để mua sắm với giá tốt nhất. Miễn phí mãi mãi.
                  </p>

                  <form onSubmit={handleRegisterSubmit} className="auth-form register-form">
                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">👤</div>
                        <input
                          type="text"
                          name="username"
                          placeholder="Tên đăng nhập"
                          value={registerForm.username}
                          onChange={handleRegisterInputChange}
                          className={registerErrors.username ? 'error' : ''}
                        />
                      </div>
                      {registerErrors.username && <span className="error-message">{registerErrors.username}</span>}
                    </div>

                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">✉️</div>
                        <input
                          type="email"
                          name="email"
                          placeholder="Email"
                          value={registerForm.email}
                          onChange={handleRegisterInputChange}
                          className={registerErrors.email ? 'error' : ''}
                        />
                      </div>
                      {registerErrors.email && <span className="error-message">{registerErrors.email}</span>}
                    </div>

                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">🔒</div>
                        <input
                          type="password"
                          name="password"
                          placeholder="Mật khẩu"
                          value={registerForm.password}
                          onChange={handleRegisterInputChange}
                          className={registerErrors.password ? 'error' : ''}
                        />
                      </div>
                      {registerErrors.password && <span className="error-message">{registerErrors.password}</span>}
                    </div>

                    <div className="form-group">
                      <div className="input-container">
                        <div className="input-icon">👨‍💼</div>
                        <input
                          type="text"
                          name="fullName"
                          placeholder="Họ và tên"
                          value={registerForm.fullName}
                          onChange={handleRegisterInputChange}
                          className={registerErrors.fullName ? 'error' : ''}
                        />
                      </div>
                      {registerErrors.fullName && <span className="error-message">{registerErrors.fullName}</span>}
                    </div>

                    <button 
                      type="submit" 
                      className="auth-button"
                      disabled={registerLoading}
                    >
                      {registerLoading ? 'Đang đăng ký...' : 'Đăng ký'}
                      <span className="button-arrow">→</span>
                    </button>
                  </form>

                  <p className="auth-link">
                    Đã có tài khoản? <button onClick={() => onSwitchMode('login')} className="auth-link-button">Đăng nhập</button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthModal

