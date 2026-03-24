import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import RegisterIllustration from '@/components/RegisterIllustration/RegisterIllustration'
import './Register.css'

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

const Register: React.FC = () => {
  const [formData, setFormData] = useState<RegisterForm>({
    username: '',
    email: '',
    password: '',
    fullName: '',
    phoneNumber: '',
    address: ''
  })

  const [errors, setErrors] = useState<ValidationErrors>({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const validateForm = (): boolean => {
    const newErrors: ValidationErrors = {}

    // Username validation
    if (!formData.username.trim()) {
      newErrors.username = 'Tên đăng nhập là bắt buộc'
    } else if (formData.username.length < 3 || formData.username.length > 50) {
      newErrors.username = 'Tên đăng nhập phải có từ 3-50 ký tự'
    } else if (!/^[a-zA-Z0-9]+$/.test(formData.username)) {
      newErrors.username = 'Tên đăng nhập chỉ được chứa chữ cái và số'
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email là bắt buộc'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Email không hợp lệ'
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Mật khẩu là bắt buộc'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự'
    }

    // Full name validation
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Họ và tên là bắt buộc'
    } else if (formData.fullName.length > 100) {
      newErrors.fullName = 'Họ và tên không được quá 100 ký tự'
    }

    // Phone number validation (optional)
    if (formData.phoneNumber && !/^[0-9]{10,11}$/.test(formData.phoneNumber)) {
      newErrors.phoneNumber = 'Số điện thoại không hợp lệ'
    }

    // Address validation (optional)
    if (formData.address && formData.address.length > 500) {
      newErrors.address = 'Địa chỉ không được quá 500 ký tự'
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
    
    // Clear error when user starts typing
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
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        // Redirect to login page after 2 seconds
        setTimeout(() => {
          window.location.href = '/login'
        }, 2000)
      } else {
        // Handle validation errors from server
        if (data.errors) {
          setErrors(data.errors)
        } else {
          setErrors({ username: data.message || 'Có lỗi xảy ra khi đăng ký' })
        }
      }
    } catch (error) {
      setErrors({ username: 'Không thể kết nối đến server' })
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="register-success">
        <div className="success-content">
          <div className="success-icon">✓</div>
          <h2>Đăng ký thành công!</h2>
          <p>Chuyển hướng đến trang đăng nhập...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="register-page">
      <div className="register-container">
        {/* Left side - Illustration */}
        <div className="register-illustration">
          <RegisterIllustration />
        </div>

        {/* Right side - Registration Form */}
        <div className="register-form-section">
          <div className="register-form-container">
            <h1 className="register-title">Tạo tài khoản ngay</h1>
            <p className="register-description">
              Tham gia KM Shop để mua sắm với giá tốt nhất. Miễn phí mãi mãi.
            </p>

            <form onSubmit={handleSubmit} className="register-form">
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
                  <div className="input-icon">✉️</div>
                  <input
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className={errors.email ? 'error' : ''}
                  />
                </div>
                {errors.email && <span className="error-message">{errors.email}</span>}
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

              <div className="form-group">
                <div className="input-container">
                  <div className="input-icon">👨‍💼</div>
                  <input
                    type="text"
                    name="fullName"
                    placeholder="Họ và tên"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className={errors.fullName ? 'error' : ''}
                  />
                </div>
                {errors.fullName && <span className="error-message">{errors.fullName}</span>}
              </div>

              <button 
                type="submit" 
                className="register-button"
                disabled={loading}
              >
                {loading ? 'Đang đăng ký...' : 'Đăng ký'}
                <span className="button-arrow">→</span>
              </button>
            </form>

            <p className="login-link">
              Đã có tài khoản? <Link to="/login" className="login-link-text">Đăng nhập</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register
