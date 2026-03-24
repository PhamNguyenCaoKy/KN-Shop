import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { AuthModalProvider, useAuthModal } from '@/context/AuthModalContext'
import { CartProvider } from '@/context/CartContext'
import { WishlistProvider } from '@/context/WishlistContext'
import { CompareProvider } from '@/context/CompareContext'
import { ToastProvider } from '@/context/ToastContext'
import ErrorBoundary from '@/components/ErrorBoundary/ErrorBoundary'
import Layout from '@/components/Layout/Layout'
import AuthModal from '@/components/AuthModal/AuthModal'
import Home from '@/pages/Home/Home'
import About from '@/pages/About/About'
import Products from '@/pages/Products/Products'
import Contact from '@/pages/Contact/Contact'
import Register from '@/pages/Register/Register'
import Login from '@/pages/Login/Login'
import Profile from '@/pages/Profile/Profile'
import AdminDashboard from '@/pages/Admin/AdminDashboard'
import AdminOrders from '@/pages/Admin/AdminOrders'
import AdminUsers from '@/pages/Admin/AdminUsers'
import AdminProducts from '@/pages/Admin/AdminProducts'
import AdminFlashSales from '@/pages/Admin/AdminFlashSales'
import AdminCategories from '@/pages/Admin/AdminCategories'
import AdminBanners from '@/pages/Admin/AdminBanners'
import AdminPopupNotifications from '@/pages/Admin/AdminPopupNotifications'
import AdminFAQs from '@/pages/Admin/AdminFAQs'
import PopupNotification from '@/components/PopupNotification/PopupNotification'
import CompareProducts from '@/components/CompareProducts/CompareProducts'
import Checkout from '@/pages/Checkout/Checkout'
import Orders from '@/pages/Orders/Orders'
import OrderDetail from '@/pages/OrderDetail/OrderDetail'
import FAQPage from '@/pages/Profile/FAQPage'
import Wishlist from '@/pages/Wishlist/Wishlist'

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthModalProvider>
          <CartProvider>
            <WishlistProvider>
              <CompareProvider>
                <ToastProvider>
              <Router>
                <AuthModalWrapper />
                <PopupNotification />
                <Routes>
                  {/* Public routes without layout */}
                  <Route path="/register" element={<Register />} />
                  <Route path="/login" element={<Login />} />
                  
                  {/* Admin routes */}
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/orders" element={<AdminOrders />} />
                  <Route path="/admin/users" element={<AdminUsers />} />
                  <Route path="/admin/products" element={<AdminProducts />} />
                  <Route path="/admin/flashsales" element={<AdminFlashSales />} />
                  <Route path="/admin/categories" element={<AdminCategories />} />
                  <Route path="/admin/banners" element={<AdminBanners />} />
                  <Route path="/admin/popup-notifications" element={<AdminPopupNotifications />} />
                  <Route path="/admin/faqs" element={<AdminFAQs />} />
                  
                  {/* Routes with layout */}
                  <Route path="/" element={<Layout><Home /></Layout>} />
                  <Route path="/about" element={<Layout><About /></Layout>} />
                  <Route path="/products" element={<Layout><Products /></Layout>} />
                  <Route path="/contact" element={<Layout><Contact /></Layout>} />
                  <Route path="/profile/order" element={<Layout><Orders /></Layout>} />
                  <Route path="/profile/order/:orderId" element={<Layout><OrderDetail /></Layout>} />
                  <Route path="/profile/" element={<Layout><Orders /></Layout>} />
                  <Route path="/profile/info" element={<Layout><Profile /></Layout>} />
                  <Route path="/profile/faq" element={<Layout><FAQPage /></Layout>} />
                  <Route path="/profile/wishlist" element={<Layout><Wishlist /></Layout>} />
                  <Route path="/checkout" element={<Checkout />} />
                </Routes>
              </Router>
                </ToastProvider>
              </CompareProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthModalProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

const AuthModalWrapper: React.FC = () => {
  const { isOpen, mode, closeAuthModal, switchMode } = useAuthModal()
  
  return (
    <AuthModal 
      isOpen={isOpen}
      mode={mode}
      onClose={closeAuthModal}
      onSwitchMode={switchMode}
    />
  )
}

export default App
