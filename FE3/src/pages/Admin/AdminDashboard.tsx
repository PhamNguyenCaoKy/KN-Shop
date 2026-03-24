import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import './AdminDashboard.css'

interface DashboardStats {
  todayRevenue: number
  yesterdayRevenue: number
  thisMonthRevenue: number
  lastMonthRevenue: number
  todayOrders: number
  yesterdayOrders: number
  thisMonthOrders: number
  lastMonthOrders: number
  revenueGrowth: number
  orderGrowth: number
  topSellingProducts: Array<{
    productId: number
    productName: string
    quantitySold: number
    revenue: number
    percentage: number
  }>
  recentRevenue: Array<{
    date: string
    totalRevenue: number
    totalOrders: number
    averageOrderValue: number
  }>
}

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [chartData, setChartData] = useState<Array<{
    date: string
    totalRevenue: number
    totalOrders: number
    averageOrderValue: number
  }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchDashboardStats()
    fetchChartData()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/admin/reports/dashboard', {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard stats')
      }
      
      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  const fetchChartData = async () => {
    try {
      // Lấy data cho 7 ngày gần nhất
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(endDate.getDate() - 6)
      
      const requestBody = {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        groupBy: 'day'
      }

      const response = await fetch('http://localhost:5000/api/admin/reports/revenue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(requestBody)
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch chart data')
      }
      
      const data = await response.json()
      
      // Handle response format: { data: [...], totalRevenue: ..., totalOrders: ..., averageOrderValue: ... }
      if (data.data && Array.isArray(data.data)) {
        setChartData(data.data)
      } else if (Array.isArray(data)) {
        setChartData(data)
      } else {
        setChartData([])
      }
    } catch (err) {
      // Fallback to empty array if API fails
      setChartData([])
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const formatGrowth = (growth: number) => {
    const sign = growth >= 0 ? '+' : ''
    return `${sign}${growth.toFixed(1)}%`
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="dashboard-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải dữ liệu...</p>
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="dashboard-error">
          <div className="error-icon">❌</div>
          <h3>Lỗi tải dữ liệu</h3>
          <p>{error}</p>
          <button onClick={fetchDashboardStats} className="retry-btn">
            Thử lại
          </button>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="admin-dashboard">
        {/* Stats Overview */}
        <div className="stats-overview">
          <h2>Tổng quan</h2>
          <div className="stats-grid">
            <div className="stat-card revenue">
              <div className="stat-icon">💰</div>
              <div className="stat-content">
                <h3>Doanh thu hôm nay</h3>
                <p className="stat-value">{formatPrice(stats?.todayRevenue || 0)}</p>
                <div className="stat-growth">
                  <span className={`growth ${(stats?.revenueGrowth || 0) >= 0 ? 'positive' : 'negative'}`}>
                    {formatGrowth(stats?.revenueGrowth || 0)}
                  </span>
                  <span className="growth-label">so với hôm qua</span>
                </div>
              </div>
            </div>

            <div className="stat-card orders">
              <div className="stat-icon">📦</div>
              <div className="stat-content">
                <h3>Đơn hàng hôm nay</h3>
                <p className="stat-value">{stats?.todayOrders || 0}</p>
                <div className="stat-growth">
                  <span className={`growth ${(stats?.orderGrowth || 0) >= 0 ? 'positive' : 'negative'}`}>
                    {formatGrowth(stats?.orderGrowth || 0)}
                  </span>
                  <span className="growth-label">so với hôm qua</span>
                </div>
              </div>
            </div>

            <div className="stat-card monthly-revenue">
              <div className="stat-icon">📊</div>
              <div className="stat-content">
                <h3>Doanh thu tháng này</h3>
                <p className="stat-value">{formatPrice(stats?.thisMonthRevenue || 0)}</p>
                <div className="stat-growth">
                  <span className="growth-label">Tổng cộng</span>
                </div>
              </div>
            </div>

            <div className="stat-card monthly-orders">
              <div className="stat-icon">📈</div>
              <div className="stat-content">
                <h3>Đơn hàng tháng này</h3>
                <p className="stat-value">{stats?.thisMonthOrders || 0}</p>
                <div className="stat-growth">
                  <span className="growth-label">Tổng cộng</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="charts-section">
          <div className="chart-container">
            <div className="chart-header">
              <h3>Biểu đồ doanh thu</h3>
              <div className="chart-options">
                <button className="chart-btn active">Doanh thu</button>
              </div>
               {chartData.length === 0 && (
                 <div className="chart-info">
                   <small>📊 Đang tải dữ liệu thật từ API...</small>
                 </div>
               )}
               {chartData.length > 0 && (
                 <div className="chart-info">
                   <small>✅ Dữ liệu thật từ {chartData.length} ngày gần nhất</small>
                 </div>
               )}
               {chartData.length === 1 && chartData[0].totalRevenue === 0 && (
                 <div className="chart-info">
                   <small>⚠️ Chưa có doanh thu trong khoảng thời gian này</small>
                 </div>
               )}
            </div>
            <div className="chart-placeholder">
              <div className="chart-mock">
                {chartData.length > 0 && chartData.every(item => item.totalRevenue === 0) ? (
                  <div className="no-revenue-message">
                    <div className="no-revenue-icon">📊</div>
                    <h4>Chưa có doanh thu</h4>
                    <p>Không có đơn hàng nào trong khoảng thời gian này</p>
                    <small>Ngày: {chartData.map(item => new Date(item.date).toLocaleDateString('vi-VN')).join(', ')}</small>
                  </div>
                ) : (
                  <>
                    <div className="chart-bars">
                      {chartData.length > 0 ? (
                        chartData.map((item, index) => {
                          const maxRevenue = Math.max(...chartData.map(d => d.totalRevenue))
                          // Hiển thị chiều cao theo tỷ lệ doanh thu thực
                          const height = maxRevenue > 0 
                            ? Math.max((item.totalRevenue / maxRevenue) * 100, 2) // Tối thiểu 2% để thấy được
                            : 2 // Nếu không có doanh thu nào
                          
                          return (
                            <div key={index} className="chart-bar-container">

                              <div 
                                className="chart-bar" 
                                style={{ 
                                  height: `${height}%`,
                                  opacity: item.totalRevenue > 0 ? 0.8 : 0.2
                                }}
                                title={`${new Date(item.date).toLocaleDateString('vi-VN')}: ${formatPrice(item.totalRevenue)}`}
                              ></div>
                              <div className="chart-bar-value">
                                {formatPrice(item.totalRevenue)}
                              </div>
                            </div>
                          )
                        })
                      ) : (
                        // Fallback to mock data if no real data
                        [65, 80, 45, 90, 70, 85].map((height, index) => (
                          <div key={index} className="chart-bar-container">
                            <div 
                              className="chart-bar" 
                              style={{ height: `${height}%` }}
                            ></div>
                            <div className="chart-bar-value">
                              Mock {index + 1}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    <div className="chart-labels">
                      {chartData.length > 0 ? (
                        chartData.map((item, index) => (
                          <span key={index}>
                            {new Date(item.date).toLocaleDateString('vi-VN', { weekday: 'short' })}
                          </span>
                        ))
                      ) : (
                        <>
                          <span>Thứ 2</span>
                          <span>Thứ 3</span>
                          <span>Thứ 4</span>
                          <span>Thứ 5</span>
                          <span>Thứ 6</span>
                          <span>Thứ 7</span>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="chart-container">
            <div className="chart-header">
              <h3>Sản phẩm bán chạy</h3>
            </div>
            <div className="top-products">
              {stats?.topSellingProducts?.slice(0, 5).map((product, index) => (
                <div key={product.productId} className="product-item">
                  <div className="product-rank">#{index + 1}</div>
                  <div className="product-info">
                    <h4>{product.productName}</h4>
                    <p>{product.quantitySold} sản phẩm</p>
                  </div>
                  <div className="product-revenue">
                    {formatPrice(product.revenue)}
                  </div>
                </div>
              )) || (
                <div className="no-data">
                  <p>Chưa có dữ liệu sản phẩm</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="recent-activity">
          <h3>Hoạt động gần đây</h3>
          <div className="activity-list">
            {stats?.recentRevenue?.slice(2, 7).map((item, index) => (
              <div key={index} className="activity-item">
                <div className="activity-date">
                  {new Date(item.date).toLocaleDateString('vi-VN')}
                </div>
                <div className="activity-details">
                  <span className="activity-revenue">{formatPrice(item.totalRevenue)}</span>
                  <span className="activity-orders">{item.totalOrders} đơn hàng</span>
                </div>
              </div>
            )) || (
              <div className="no-data">
                <p>Chưa có hoạt động gần đây</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard