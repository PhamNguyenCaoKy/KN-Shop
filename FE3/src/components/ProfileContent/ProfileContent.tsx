import React, { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import AccountLayout from '@/components/AccountLayout/AccountLayout'
import './ProfileContent.css'

interface UserProfile {
  id: number
  username: string
  email: string
  fullName: string
  phoneNumber?: string
  address?: string
  isAdmin: boolean
}

const ProfileContent: React.FC = () => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    address: ''
  })
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [passwordErrors, setPasswordErrors] = useState<{[key: string]: string}>({})
  const [passwordNotification, setPasswordNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  useEffect(() => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    fetchProfile()
  }, [isLoggedIn, openAuthModal])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('http://localhost:5000/api/user/profile', {
        credentials: 'include'
      })

      if (response.ok) {
        const data = await response.json()
        setProfile(data)
        setFormData({
          fullName: data.fullName || '',
          phoneNumber: data.phoneNumber || '',
          address: data.address || ''
        })
      } else if (response.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      } else {
        const errorData = await response.json()
        setError(errorData.message || 'Có lỗi xảy ra khi tải thông tin profile')
      }
    } catch (err) {
      console.error('Error fetching profile:', err)
      setError('Không thể kết nối đến server')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSave = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('http://localhost:5000/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        const data = await response.json()
        setProfile(data)
        setIsEditing(false)
      } else {
        const errorData = await response.json()
        setError(errorData.message || 'Có lỗi xảy ra khi cập nhật profile')
      }
    } catch (err) {
      console.error('Error updating profile:', err)
      setError('Không thể kết nối đến server')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setFormData({
      fullName: profile?.fullName || '',
      phoneNumber: profile?.phoneNumber || '',
      address: profile?.address || ''
    })
    setIsEditing(false)
  }

  const validatePasswordForm = () => {
    const errors: {[key: string]: string} = {}
    
    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại'
    }
    
    if (!passwordData.newPassword) {
      errors.newPassword = 'Vui lòng nhập mật khẩu mới'
    } else if (passwordData.newPassword.length < 6) {
      errors.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự'
    }
    
    if (!passwordData.confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới'
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp'
    }
    
    setPasswordErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setPasswordData(prev => ({
      ...prev,
      [name]: value
    }))
    
    // Clear error when user starts typing
    if (passwordErrors[name]) {
      setPasswordErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handlePasswordSave = async () => {
    if (!validatePasswordForm()) return
    
    setLoading(true)
    try {
      const response = await fetch('http://localhost:5000/api/user/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
          confirmPassword: passwordData.confirmPassword
        })
      })

      if (response.ok) {
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        })
        setIsChangingPassword(false)
        setPasswordNotification({
          type: 'success',
          message: 'Đổi mật khẩu thành công!'
        })
        // Auto hide notification after 3 seconds
        setTimeout(() => {
          setPasswordNotification(null)
        }, 3000)
      } else {
        const errorData = await response.json()
        setPasswordNotification({
          type: 'error',
          message: errorData.message || 'Có lỗi xảy ra khi đổi mật khẩu'
        })
        // Auto hide notification after 5 seconds
        setTimeout(() => {
          setPasswordNotification(null)
        }, 5000)
      }
    } catch (error) {
      console.error('Error changing password:', error)
      setPasswordNotification({
        type: 'error',
        message: 'Không thể kết nối đến server'
      })
      // Auto hide notification after 5 seconds
      setTimeout(() => {
        setPasswordNotification(null)
      }, 5000)
    } finally {
      setLoading(false)
    }
  }

  const handlePasswordCancel = () => {
    setPasswordData({
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
    setPasswordErrors({})
    setPasswordNotification(null)
    setIsChangingPassword(false)
  }

  if (loading) {
    return (
      <AccountLayout activeTab="profile">
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Đang tải thông tin...</p>
        </div>
      </AccountLayout>
    )
  }

  if (error) {
    return (
      <AccountLayout activeTab="profile">
        <div className="error-message">
          <p>{error}</p>
          <button onClick={fetchProfile} className="btn btn-primary">
            Thử lại
          </button>
        </div>
      </AccountLayout>
    )
  }

  return (
    <AccountLayout activeTab="profile">
      <div className="profile-content">
        {/* Breadcrumbs */}
        <div className="breadcrumbs">
          <span>Trang chủ</span>
          <span>›</span>
          <span>Tài khoản</span>
        </div>

        {/* Page Header */}
        <div className="profile-header">
          <h1>Thông tin cá nhân</h1>
          <p className="profile-subtitle">
            Quản lý thông tin tài khoản của bạn
          </p>
        </div>

        {/* Profile Content */}
        <div className="profile-content-card">
          <div className="profile-info-section">
            <div className="section-header">
              <h3>Thông tin cơ bản</h3>
              {!isEditing && (
                <button 
                  className="btn btn-outline"
                  onClick={() => setIsEditing(true)}
                >
                  Chỉnh sửa
                </button>
              )}
            </div>

            <div className="profile-form">
              <div className="form-group">
                <label className="form-label">Tên đăng nhập</label>
                <input
                  type="text"
                  className="form-input"
                  value={profile?.username || ''}
                  disabled
                />
              </div>

              <div className="form-group">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-input"
                  value={profile?.email || ''}
                  disabled
                />
              </div>

              <div className="form-group">
                <label className="form-label">Họ và tên</label>
                <input
                  type="text"
                  name="fullName"
                  className="form-input"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Số điện thoại</label>
                <input
                  type="tel"
                  name="phoneNumber"
                  className="form-input"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Nhập số điện thoại"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Địa chỉ</label>
                <textarea
                  name="address"
                  className="form-textarea"
                  value={formData.address}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Nhập địa chỉ"
                  rows={3}
                />
              </div>

              {isEditing && (
                <div className="form-actions">
                  <button 
                    className="btn btn-secondary"
                    onClick={handleCancel}
                  >
                    Hủy
                  </button>
                  <button 
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={loading}
                  >
                    {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="password-section">
            <div className="section-header">
              <h3>Đổi mật khẩu</h3>
              {!isChangingPassword && (
                <button 
                  className="btn btn-outline"
                  onClick={() => setIsChangingPassword(true)}
                >
                  Đổi mật khẩu
                </button>
              )}
            </div>

            {isChangingPassword && (
              <div className="password-form">
                <div className="form-group">
                  <label className="form-label">Mật khẩu hiện tại</label>
                  <input
                    type="password"
                    name="currentPassword"
                    className="form-input"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Nhập mật khẩu hiện tại"
                  />
                  {passwordErrors.currentPassword && (
                    <span className="error-message">{passwordErrors.currentPassword}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Mật khẩu mới</label>
                  <input
                    type="password"
                    name="newPassword"
                    className="form-input"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    placeholder="Nhập mật khẩu mới"
                  />
                  {passwordErrors.newPassword && (
                    <span className="error-message">{passwordErrors.newPassword}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Xác nhận mật khẩu mới</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    className="form-input"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    placeholder="Nhập lại mật khẩu mới"
                  />
                  {passwordErrors.confirmPassword && (
                    <span className="error-message">{passwordErrors.confirmPassword}</span>
                  )}
                </div>

                <div className="form-actions">
                  <button 
                    className="btn btn-secondary"
                    onClick={handlePasswordCancel}
                  >
                    Hủy
                  </button>
                  <button 
                    className="btn btn-primary"
                    onClick={handlePasswordSave}
                    disabled={loading}
                  >
                    {loading ? 'Đang xử lý...' : 'Đổi mật khẩu'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Password Notification */}
        {passwordNotification && (
          <div className={`password-notification ${passwordNotification.type}`}>
            <div className="notification-content">
              <span className="notification-icon">
                {passwordNotification.type === 'success' ? '✅' : '❌'}
              </span>
              <span className="notification-message">{passwordNotification.message}</span>
              <button 
                className="notification-close"
                onClick={() => setPasswordNotification(null)}
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </AccountLayout>
  )
}

export default ProfileContent