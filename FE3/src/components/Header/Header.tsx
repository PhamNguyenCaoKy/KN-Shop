import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useCompare } from '@/context/CompareContext'
import { Category } from '@/types'
import CartModal from '@/components/CartModal/CartModal'
import CompareProducts from '@/components/CompareProducts/CompareProducts'
import './Header.css'

const Header: React.FC = () => {
  const { user, logout, isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { totalItems } = useCart()
  const { compareProducts } = useCompare()
  const navigate = useNavigate()
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isCompareOpen, setIsCompareOpen] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [hoveredCategoryId, setHoveredCategoryId] = useState<number | null>(null)

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/product/categories/tree')
      
      if (response.ok) {
        const data = await response.json()
        
        // Handle different response formats
        let categoriesData: Category[]
        if (Array.isArray(data)) {
          categoriesData = data
        } else if (data.categories && Array.isArray(data.categories)) {
          categoriesData = data.categories
        } else {
          categoriesData = []
        }
        
        // Only show parent categories (categories without parentId)
        const parentCategories = categoriesData.filter(cat => 
          cat.parentId === null
        )
        
        setCategories(parentCategories)
      }
    } catch (error) {
      // Silently fail - categories are optional
    }
  }

  const handleAddToCart = () => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }
    setIsCartOpen(true)
  }

  const handleOpenLogin = () => {
    openAuthModal('login')
  }

  const handleOpenRegister = () => {
    openAuthModal('register')
  }

  return (
    <header className="header">
      {/* Top Header: Logo + Main Navigation */}
      <div className="header-top">
        <div className="container">
          <div className="header-content">
            <div className="logo">
              <Link to="/">KM Shop</Link>
            </div>
            <nav className="nav">
              <ul className="nav-list">
                <li className="nav-item">
                  <Link to="/" className="nav-link">Trang chủ</Link>
                </li>
                <li className="nav-item">
                  <Link to="/products" className="nav-link">Sản phẩm</Link>
                </li>
                <li className="nav-item">
                  <Link to="/about" className="nav-link">Giới thiệu</Link>
                </li>
                <li className="nav-item">
                  <Link to="/contact" className="nav-link">Liên hệ</Link>
                </li>
                
                {/* Compare Icon */}
                <li className="nav-item">
                  <button className="compare-icon" onClick={() => setIsCompareOpen(true)}>
                    <span className="compare-icon-symbol">⚖️</span>
                    {compareProducts.length > 0 && (
                      <span className="compare-badge">{compareProducts.length}</span>
                    )}
                  </button>
                </li>
                
                {/* Cart Icon */}
                <li className="nav-item">
                  <button className="cart-icon" onClick={handleAddToCart}>
                    <span className="cart-icon-symbol">🛒</span>
                    {totalItems > 0 && (
                      <span className="cart-badge">{totalItems}</span>
                    )}
                  </button>
                </li>
                
                {isLoggedIn ? (
                  <li className="nav-item user-menu">
                    <div className="user-info">
                      <span className="user-greeting">Xin chào,</span>
                      <span className="user-name">{user?.fullName}</span>
                      <div className="user-dropdown">
                        <button className="user-dropdown-toggle" onClick={() => navigate('/profile/')}>
                          <div className="user-avatar">
                            {user?.fullName?.charAt(0).toUpperCase()}
                          </div>
                          <span className="dropdown-arrow">▼</span>
                        </button>
                        <div className="user-dropdown-menu">
                          <div className="user-details">
                            <p className="user-email">{user?.email}</p>
                            <p className="user-username">@{user?.username}</p>
                          </div>
                          <div className="dropdown-divider"></div>
                          
                          {user?.isAdmin && (
                            <button 
                              onClick={() => navigate('/admin')} 
                              className="dropdown-item admin-item"
                            >
                              Quản trị viên
                            </button>
                          )}
                          
                          <button onClick={logout} className="dropdown-item logout-item">
                            Đăng xuất
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ) : (
                  <li className="nav-item">
                    <button onClick={handleOpenRegister} className="nav-link register-link">Sign Up</button>
                    <button onClick={handleOpenLogin} className="nav-link register-link">Sign In</button>
                  </li>
                )}
              </ul>
            </nav>
          </div>
        </div>
      </div>

      {/* Bottom Header: Categories Navigation */}
      {categories.length > 0 && (
        <div className="header-categories">
          <div className="container">
            <nav className="categories-nav">
              <ul className="categories-list">
                {categories.map((category) => (
                  <li 
                    key={category.id} 
                    className="category-nav-item"
                    onMouseEnter={() => {
                      if (category.children && category.children.length > 0) {
                        setHoveredCategoryId(category.id)
                      }
                    }}
                  >
                    <Link 
                      to={`/products?categoryId=${category.id}`} 
                      className="category-link"
                      onMouseEnter={() => {
                        if (category.children && category.children.length > 0) {
                          setHoveredCategoryId(category.id)
                        }
                      }}
                    >
                      {category.name}
                      {category.children && category.children.length > 0 && (
                        <span className="category-arrow">▼</span>
                      )}
                    </Link>
                    
                    {/* Category Children Dropdown */}
                    {hoveredCategoryId === category.id && 
                     category.children && 
                     category.children.length > 0 && (
                      <div 
                        className="category-dropdown-menu"
                        onMouseEnter={() => setHoveredCategoryId(category.id)}
                        onMouseLeave={() => setHoveredCategoryId(null)}
                      >
                        <div className="category-dropdown-content">
                          {category.children.map((child) => (
                            <Link
                              key={child.id}
                              to={`/products?categoryId=${child.id}`}
                              className="category-dropdown-item"
                              onClick={() => setHoveredCategoryId(null)}
                            >
                              {child.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}
      
      {/* Cart Modal */}
      <CartModal 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
      />
      
      {/* Compare Products Modal */}
      <CompareProducts 
        isOpen={isCompareOpen} 
        onClose={() => setIsCompareOpen(false)} 
      />
    </header>
  )
}

export default Header
