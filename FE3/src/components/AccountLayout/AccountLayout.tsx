import React, { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import './AccountLayout.css'

interface AccountLayoutProps {
  children: React.ReactNode
  onTabChange?: (tab: string) => void
  activeTab?: string
}

const AccountLayout: React.FC<AccountLayoutProps> = ({ 
  children, 
  onTabChange, 
  activeTab: propActiveTab 
}) => {
  const location = useLocation()
  const navigate = useNavigate()
  const [internalActiveTab, setInternalActiveTab] = useState<string>('')

  // Determine active tab based on current route or prop
  React.useEffect(() => {
    if (propActiveTab) {
      setInternalActiveTab(propActiveTab)
    } else if (location.pathname === '/profile/order' || location.pathname === '/profile/') {
      setInternalActiveTab('orders')
    } else if (location.pathname === '/profile/info') {
      setInternalActiveTab('profile')
    } else if (location.pathname === '/profile/faq') {
      setInternalActiveTab('faq')
    } else if (location.pathname === '/profile/wishlist') {
      setInternalActiveTab('wishlist')
    } else if (location.pathname === '/contact') {
      setInternalActiveTab('contact')
    }
  }, [location.pathname, propActiveTab])

  const handleTabClick = (tab: string) => {
    if (tab === 'profile') {
      navigate('/profile/info')
    } else if (tab === 'orders') {
      navigate('/profile/order')
    } else if (tab === 'faq') {
      navigate('/profile/faq')
    } else if (tab === 'wishlist') {
      navigate('/profile/wishlist')
    } else {
      setInternalActiveTab(tab)
      if (onTabChange) {
        onTabChange(tab)
      }
    }
  }

  return (
    <div className="account-page">
      <div className="account-layout">
        {/* Sidebar Navigation */}
        <div className="account-sidebar">
          <div className="sidebar-header">
            <h2>Tài khoản của tôi</h2>
          </div>
          <nav className="sidebar-nav">
            <button 
              className={`sidebar-nav-item ${internalActiveTab === 'profile' ? 'active' : ''}`}
              onClick={() => handleTabClick('profile')}
            >
              <span className="nav-icon">👤</span>
              <span>Thông tin cá nhân</span>
            </button>
            <button 
              className={`sidebar-nav-item ${internalActiveTab === 'orders' ? 'active' : ''}`}
              onClick={() => handleTabClick('orders')}
            >
              <span className="nav-icon">📋</span>
              <span>Đơn hàng của tôi</span>
            </button>
            <button 
              className={`sidebar-nav-item ${internalActiveTab === 'faq' ? 'active' : ''}`}
              onClick={() => handleTabClick('faq')}
            >
              <span className="nav-icon">🎧</span>
              <span>Hỗ trợ khách hàng</span>
            </button>
            <button 
              className={`sidebar-nav-item ${internalActiveTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => handleTabClick('wishlist')}
            >
              <span className="nav-icon">❤️</span>
              <span>Sản phẩm yêu thích</span>
            </button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="account-main">
          {children}
        </div>
      </div>
    </div>
  )
}

export default AccountLayout