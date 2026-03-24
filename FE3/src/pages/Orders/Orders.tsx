import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import AccountLayout from '@/components/AccountLayout/AccountLayout'
import ProfileContent from '@/components/ProfileContent/ProfileContent'
import './Orders.css'

// Order list item (from /api/user/orders) - chỉ có thông tin cơ bản
interface OrderListItem {
  id: number
  orderNumber: string
  totalAmount: number
  status: number
  paymentMethod: number
  isPaid: boolean
  paidAt?: string
  createdAt: string
  productNames: string[]
}

interface OrdersResponse {
  orders: OrderListItem[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

const Orders: React.FC = () => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const [orders, setOrders] = useState<OrderListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [totalCount, setTotalCount] = useState(0)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<string>('orders')
  const pageSize = 4    

  useEffect(() => {
    if (!isLoggedIn) {
      setError('Vui lòng đăng nhập để xem đơn hàng')
      setLoading(false)
      return
    }

    fetchOrders()
  }, [isLoggedIn, currentPage])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch(
        `http://localhost:5000/api/user/orders?page=${currentPage}&pageSize=${pageSize}`,
        {
          credentials: 'include'
        }
      )

      if (response.ok) {
        const data: OrdersResponse = await response.json()
        console.log('[Orders] Fetched orders:', {
          ordersCount: data.orders.length,
          totalCount: data.totalCount,
          page: data.page,
          totalPages: data.totalPages,
          orders: data.orders
        })
        setOrders(data.orders)
        setTotalPages(data.totalPages)
        setTotalCount(data.totalCount)
      } else if (response.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
      } else {
        const errorData = await response.json()
        console.error('[Orders] Error fetching orders:', errorData)
        setError(errorData.message || 'Có lỗi xảy ra khi tải đơn hàng')
      }
    } catch (err) {
      console.error('Error fetching orders:', err)
      setError('Không thể kết nối đến server')
    } finally {
      setLoading(false)
    }
  }

  const getStatusText = (status: number) => {
    switch (status) {
      case 0: return 'Chờ xử lý'
      case 1: return 'Đã xác nhận'
      case 2: return 'Đã giao hàng'
      case 3: return 'Đã nhận hàng'
      case 4: return 'Đã hủy'
      default: return 'Không xác định'
    }
  }

  const getStatusClass = (status: number) => {
    switch (status) {
      case 0: return 'status-pending'
      case 1: return 'status-confirmed'
      case 2: return 'status-shipped'
      case 3: return 'status-delivered'
      case 4: return 'status-cancelled'
      default: return 'status-unknown'
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status)
    setCurrentPage(1) // Reset về trang đầu khi filter
  }

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
  }

  const getFilteredOrders = () => {
    if (statusFilter === 'all') return orders
    return orders.filter(order => {
      switch (statusFilter) {
        case 'pending': return order.status === 0
        case 'confirmed': return order.status === 1
        case 'shipped': return order.status === 2
        case 'delivered': return order.status === 3
        case 'cancelled': return order.status === 4
        default: return true
      }
    })
  }

  const OrdersContent = () => (
    <>
      {/* Breadcrumbs */}
      <div className="breadcrumbs">
        <Link to="/">Trang chủ</Link>
        <span>›</span>
        <span>Tài khoản</span>
        <span>›</span>
        <span>Đơn hàng của tôi</span>
      </div>

      {/* Page Header */}
      <div className="orders-header">
        <h1>Đơn hàng của tôi</h1>
        <p className="orders-subtitle">
          Tổng cộng {totalCount} đơn hàng
        </p>
      </div>

      {/* Status Filters */}
      <div className="status-filters">
        <button 
          className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('all')}
        >
          Tất cả
        </button>
        <button 
          className={`filter-btn ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('pending')}
        >
          Chờ xử lý
        </button>
        <button 
          className={`filter-btn ${statusFilter === 'confirmed' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('confirmed')}
        >
          Đã xác nhận
        </button>
        <button 
          className={`filter-btn ${statusFilter === 'shipped' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('shipped')}
        >
          Đã giao hàng
        </button>
        <button 
          className={`filter-btn ${statusFilter === 'delivered' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('delivered')}
        >
          Đã nhận hàng
        </button>
        <button 
          className={`filter-btn ${statusFilter === 'cancelled' ? 'active' : ''}`}
          onClick={() => handleStatusFilter('cancelled')}
        >
          Đã hủy
        </button>
      </div>

      {/* Orders List */}
      {getFilteredOrders().length === 0 ? (
        <div className="empty-orders">
          <div className="empty-icon">📦</div>
          <h3>Chưa có đơn hàng nào</h3>
          <p>Bạn chưa có đơn hàng nào. Hãy bắt đầu mua sắm!</p>
          <Link to="/products" className="btn btn-primary">
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <>
          <div className="orders-list">
            {getFilteredOrders().map((order) => (
              <div key={order.id} className="order-card-new">
                <div className="order-status-indicator">
                  <div className={`status-dot ${getStatusClass(order.status)}`}></div>
                  <span className="status-text">{getStatusText(order.status)}</span>
                </div>
                
                <div className="order-content">
                  <div className="order-info">
                    <div className="order-date">{formatDate(order.createdAt)}</div>
                    <div className="order-number">#{order.orderNumber}</div>
                  </div>
                  
                  <div className="order-products-new">
                    <div className="product-thumbnail">
                      <div className="thumbnail-placeholder">
                        📦
                      </div>
                      {order.productNames.length > 1 && (
                        <div className="more-items-badge">
                          +{order.productNames.length - 1}
                        </div>
                      )}
                    </div>
                    <div className="product-description">
                      <div className="product-names">
                        {order.productNames.slice(0, 2).join(' | ')}
                        {order.productNames.length > 2 && ` & ${order.productNames.length - 2} sản phẩm khác`}
                      </div>
                    </div>
                  </div>
                  
                  <div className="order-total">
                    {formatPrice(order.totalAmount)}
                  </div>
                  
                  <Link to={`/profile/order/${order.id}`} className="order-arrow">
                    →
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
              >
                ← Trước
              </button>
              
              <div className="pagination-numbers">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    className={`pagination-number ${page === currentPage ? 'active' : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                ))}
              </div>
              
              <button
                className="pagination-btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Sau →
              </button>
            </div>
          )}
        </>
      )}
    </>
  )

  if (!isLoggedIn) {
    return (
      <div className="orders-page">
        <div className="container">
          <div className="orders-header">
            <h1>Đơn hàng của tôi</h1>
          </div>
          <div className="error-message">
            <p>Vui lòng đăng nhập để xem đơn hàng của bạn.</p>
            <button onClick={() => openAuthModal('login')} className="btn btn-primary">Đăng nhập</button>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <AccountLayout>
        <div className="loading">
          <div className="loading-spinner"></div>
          <p>Đang tải đơn hàng...</p>
        </div>
      </AccountLayout>
    )
  }

  if (error) {
    return (
      <AccountLayout>
        <div className="error-message">
          <p>{error}</p>
          <button onClick={fetchOrders} className="btn btn-primary">
            Thử lại
          </button>
        </div>
      </AccountLayout>
    )
  }

  return (
    <AccountLayout 
      activeTab={activeTab} 
      onTabChange={handleTabChange}
    >
      {activeTab === 'profile' ? <ProfileContent /> : <OrdersContent />}
    </AccountLayout>
  )
}

export default Orders