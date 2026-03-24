import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import Portal from '@/components/Portal/Portal'
import './AdminOrders.css'

interface Order {
  id: number
  orderNumber: string
  userId: number
  customerName: string
  customerPhone: string
  customerAddress: string
  notes?: string
  subTotal: number
  shippingFee: number
  totalAmount: number
  status: number
  paymentMethod: number
  isPaid: boolean
  paidAt?: string
  createdAt: string
  orderItems: Array<{
    id: number
    productId: number
    productName: string
    productImage: string
    unitPrice: number
    quantity: number
    totalPrice: number
    selectedAttributes?: string | null
  }>
}

const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [loadingOrderDetail, setLoadingOrderDetail] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const PAGE_SIZE = 10

  useEffect(() => {
    fetchOrders()
  }, [currentPage, statusFilter, searchTerm])

  const fetchOrders = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: PAGE_SIZE.toString(),
        ...(statusFilter && { status: statusFilter }),
        ...(searchTerm && { search: searchTerm })
      })

      const response = await fetch(`http://localhost:5000/api/admin/orders?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch orders')
      }
      
      const data = await response.json()
      const ordersData = data.orders || data
      setOrders(ordersData)

      // Try to determine total pages robustly from various possible response shapes
      const totalCountHeader = response.headers.get('X-Total-Count')
      const totalCount =
        (typeof data.totalCount === 'number' ? data.totalCount : undefined) ??
        (typeof data.count === 'number' ? data.count : undefined) ??
        (typeof data.total === 'number' ? data.total : undefined) ??
        (totalCountHeader ? parseInt(totalCountHeader, 10) : undefined)

      const apiTotalPages = typeof data.totalPages === 'number' ? data.totalPages : undefined
      const computedTotalPages =
        apiTotalPages ??
        (typeof totalCount === 'number'
          ? Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
          : // Fallback: if we received a full page of items, assume there may be a next page
            (Array.isArray(ordersData) && ordersData.length === PAGE_SIZE ? currentPage + 1 : 1))

      setTotalPages(computedTotalPages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const updateOrderStatus = async (orderId: number, newStatus: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus })
      })
      
      if (!response.ok) {
        throw new Error('Failed to update order status')
      }
      
      // Refresh orders list
      fetchOrders()
      
      // Update selected order if it's the one being updated
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status')
    }
  }

  const getStatusText = (status: number) => {
    const statusMap = {
      0: 'Chờ xử lý',
      1: 'Đã xác nhận',
      2: 'Đang giao',
      4: 'Đã nhận hàng',
      5: 'Đã hủy'
    }
    return statusMap[status as keyof typeof statusMap] || 'Không xác định'
  }

  const getStatusClass = (status: number) => {
    const classMap = {
      0: 'pending',
      1: 'confirmed',
      2: 'Processing',
      4: 'delivered',
      5: 'cancelled'
    }
    return classMap[status as keyof typeof classMap] || 'unknown'
  }

  const getPaymentMethodText = (method: number) => {
    const methodMap = {
      0: 'COD',
      1: 'VnPay',
    }
    return methodMap[method as keyof typeof methodMap] || 'Không xác định'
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

  const statusOptions = [
    { value: '', label: 'Tất cả trạng thái' },
    { value: '0', label: 'Chờ xử lý' },
    { value: '1', label: 'Đã xác nhận' },
    { value: '2', label: 'Đang giao' },
    { value: '4', label: 'Đã nhận hàng' },
    { value: '5', label: 'Đã hủy' }
  ]

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-orders-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách đơn hàng...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="admin-orders">
        <div className="orders-header">
          <h2>Quản lý đơn hàng</h2>
          <div className="orders-actions">
            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm kiếm đơn hàng..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="search-icon">🔍</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="status-filter"
            >
              {statusOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="orders-content">
          <div className="orders-list">
            <div className="orders-table">
               <div className="table-header">
                 <div className="col-order-number">Mã đơn hàng</div>
                 <div className="col-customer">Khách hàng</div>
                 <div className="col-amount">Tổng tiền</div>
                 <div className="col-status">Trạng thái</div>
                 <div className="col-payment">Thanh toán</div>
                 <div className="col-date">Ngày đặt</div>
               </div>

              <div className="table-body">
                {orders.map(order => (
                  <div key={order.id} className="table-row">
                    <div className="col-order-number">
                      <span className="order-number">{order.orderNumber}</span>
                    </div>
                    <div className="col-customer">
                      <div className="customer-info">
                        <span className="customer-name">{order.customerName}</span>
                        <span className="customer-phone">{order.customerPhone}</span>
                      </div>
                    </div>
                     <div className="col-amount">
                       <div className="amount-with-actions">
                         <span className="amount">{formatPrice(order.totalAmount)}</span>
                         
                       </div>
                     </div>
                     <div className="col-status">
                       <span className={`status-badge ${getStatusClass(order.status)}`}>
                         {getStatusText(order.status)}
                       </span>
                     </div>
                     <div className="col-payment">
                       <div className="payment-info">
                         <span className="payment-method">{getPaymentMethodText(order.paymentMethod)}</span>
                         <span className={`payment-status ${order.isPaid ? 'paid' : 'unpaid'}`}>
                           {order.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                         </span>
                       </div>
                     </div>
                     <div className="col-date">
                       <span className="order-date">{formatDate(order.createdAt)}</span>
                       <div className="actions-row">
                           <button
                             className="btn-view"
                             onClick={async () => {
                               setLoadingOrderDetail(true)
                               try {
                                 const response = await fetch(`http://localhost:5000/api/admin/orders/${order.id}`, {
                                   credentials: 'include'
                                 })
                                 if (response.ok) {
                                   const orderDetail = await response.json()
                                   setSelectedOrder(orderDetail)
                                 } else {
                                   setSelectedOrder(order)
                                 }
                               } catch (err) {
                                 console.error('Error fetching order detail:', err)
                                 setSelectedOrder(order)
                               } finally {
                                 setLoadingOrderDetail(false)
                               }
                             }}
                           >
                             Xem
                           </button>
                           <select
                             className="status-select"
                             value={order.status}
                             onChange={(e) => updateOrderStatus(order.id, parseInt(e.target.value))}
                           >
                             {statusOptions.slice(1).map(option => (
                               <option key={option.value} value={option.value}>
                                 {option.label}
                               </option>
                             ))}
                           </select>
                         </div>
                     </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                >
                  ←
                </button>

                <div className="pagination-numbers">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      className={`page-number ${page === currentPage ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <span className="page-info">
                  Trang {currentPage} / {totalPages}
                </span>

                <button
                  className="page-btn"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                >
                  →
                </button>
              </div>
            )}
          </div>

          {/* Order Detail Modal */}
          {selectedOrder && (
            <Portal>
            <div className="order-detail-modal">
              <div className="modal-overlay" onClick={() => setSelectedOrder(null)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Chi tiết đơn hàng {selectedOrder.orderNumber}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setSelectedOrder(null)}
                  >
                    ×
                  </button>
                </div>
                
                <div className="modal-body">
                  <div className="order-info-grid">
                    <div className="info-section">
                      <h4>Thông tin khách hàng</h4>
                      <div className="info-item">
                        <span className="label">Họ tên:</span>
                        <span className="value">{selectedOrder.customerName}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Số điện thoại:</span>
                        <span className="value">{selectedOrder.customerPhone}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Địa chỉ:</span>
                        <span className="value">{selectedOrder.customerAddress}</span>
                      </div>
                      {selectedOrder.notes && (
                        <div className="info-item">
                          <span className="label">Ghi chú:</span>
                          <span className="value">{selectedOrder.notes}</span>
                        </div>
                      )}
                    </div>

                    <div className="info-section">
                      <h4>Thông tin đơn hàng</h4>
                      <div className="info-item">
                        <span className="label">Trạng thái:</span>
                        <span className={`value status ${getStatusClass(selectedOrder.status)}`}>
                          {getStatusText(selectedOrder.status)}
                        </span>
                      </div>
                      <div className="info-item">
                        <span className="label">Phương thức thanh toán:</span>
                        <span className="value">{getPaymentMethodText(selectedOrder.paymentMethod)}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Trạng thái thanh toán:</span>
                        <span className={`value ${selectedOrder.isPaid ? 'paid' : 'unpaid'}`}>
                          {selectedOrder.isPaid ? 'Đã thanh toán' : 'Chưa thanh toán'}
                        </span>
                      </div>
                      <div className="info-item">
                        <span className="label">Ngày đặt:</span>
                        <span className="value">{formatDate(selectedOrder.createdAt)}</span>
                      </div>
                      {selectedOrder.paidAt && (
                        <div className="info-item">
                          <span className="label">Ngày thanh toán:</span>
                          <span className="value">{formatDate(selectedOrder.paidAt)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="order-items-section">
                    <h4>Sản phẩm đã đặt</h4>
                    <div className="items-list">
                      {selectedOrder.orderItems.map(item => (
                        <div key={item.id} className="order-item">
                          <div className="item-image">
                            <img src={item.productImage} alt={item.productName} />
                          </div>
                          <div className="item-info">
                            <h5>{item.productName}</h5>
                            {item.selectedAttributes && (() => {
                              try {
                                const attributes = JSON.parse(item.selectedAttributes) as Array<{ name: string; value: string }>
                                if (attributes && attributes.length > 0) {
                                  return (
                                    <div className="item-attributes">
                                      {attributes.map((attr, idx) => (
                                        <span key={idx} className="attribute-tag">
                                          {attr.name}: {attr.value}
                                        </span>
                                      ))}
                                    </div>
                                  )
                                }
                              } catch (e) {
                                console.error('Error parsing attributes:', e)
                              }
                              return null
                            })()}
                            <p>Số lượng: {item.quantity}</p>
                            <p>Đơn giá: {formatPrice(item.unitPrice || 0)}</p>
                          </div>
                          <div className="item-total">
                            {formatPrice(item.totalPrice)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="order-summary">
                    <div className="summary-item">
                      <span className="label">Tạm tính:</span>
                      <span className="value">{formatPrice(selectedOrder.subTotal)}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Phí vận chuyển:</span>
                      <span className="value">{formatPrice(selectedOrder.shippingFee)}</span>
                    </div>
                    <div className="summary-item total">
                      <span className="label">Tổng cộng:</span>
                      <span className="value">{formatPrice(selectedOrder.totalAmount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            </Portal>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminOrders
