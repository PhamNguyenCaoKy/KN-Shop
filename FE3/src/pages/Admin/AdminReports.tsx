import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import './AdminReports.css'

interface RevenueData {
  date: string
  totalRevenue: number
  totalOrders: number
  averageOrderValue: number
}

interface SalesData {
  date: string
  totalProductsSold: number
  totalOrders: number
  totalRevenue: number
  topProducts: Array<{
    productId: number
    productName: string
    quantitySold: number
    revenue: number
    percentage: number
  }>
}

interface TopProduct {
  productId: number
  productName: string
  quantitySold: number
  revenue: number
  percentage: number
}

const AdminReports: React.FC = () => {
  const [revenueData, setRevenueData] = useState<RevenueData[]>([])
  const [salesData, setSalesData] = useState<SalesData[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'revenue' | 'sales' | 'products'>('revenue')
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  })
  const [groupBy, setGroupBy] = useState<'day' | 'week' | 'month'>('day')

  useEffect(() => {
    fetchReports()
  }, [dateRange, groupBy])

  const fetchReports = async () => {
    try {
      setLoading(true)
      
      // Fetch revenue data
      const revenueResponse = await fetch(
        `http://localhost:5000/api/admin/reports/revenue?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}&groupBy=${groupBy}`,
        { credentials: 'include' }
      )
      
      if (revenueResponse.ok) {
        // parse response and log to help debug missing column issues
        const fetchedRevenueData = await revenueResponse.json()
  
        setRevenueData(Array.isArray(fetchedRevenueData) ? fetchedRevenueData : [])
      }

      // Fetch sales data
      const salesResponse = await fetch(
        `http://localhost:5000/api/admin/reports/sales?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}&groupBy=${groupBy}`,
        { credentials: 'include' }
      )
      
      if (salesResponse.ok) {
        const salesData = await salesResponse.json()
        setSalesData(Array.isArray(salesData) ? salesData : [])
      }

      // Fetch top products
      const topProductsResponse = await fetch(
        `http://localhost:5000/api/admin/reports/top-products?startDate=${dateRange.startDate}&endDate=${dateRange.endDate}&limit=10`,
        { credentials: 'include' }
      )
      
      if (topProductsResponse.ok) {
        const topProductsData = await topProductsResponse.json()
        setTopProducts(Array.isArray(topProductsData) ? topProductsData : [])
      }
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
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

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    if (groupBy === 'day') {
      return date.toLocaleDateString('vi-VN', { month: 'short', day: 'numeric' })
    } else if (groupBy === 'week') {
      return `Tuần ${Math.ceil(date.getDate() / 7)}`
    } else {
      return date.toLocaleDateString('vi-VN', { month: 'short', year: 'numeric' })
    }
  }

  const getMaxValue = (data: number[]) => {
    return Math.max(...data, 1)
  }

  const renderRevenueChart = () => {
    if (!revenueData.length) return <div className="no-data">Không có dữ liệu doanh thu</div>
    
    const maxRevenue = getMaxValue(revenueData.map(d => d.totalRevenue))
    const maxOrders = getMaxValue(revenueData.map(d => d.totalOrders))
    
    return (
      <div className="chart-container">
        <div className="chart-header">
          <h3>Biểu đồ doanh thu</h3>
          <div className="chart-options">
            <button 
              className={`chart-btn ${activeTab === 'revenue' ? 'active' : ''}`}
              onClick={() => setActiveTab('revenue')}
            >
              Doanh thu
            </button>
            <button 
              className={`chart-btn ${activeTab === 'sales' ? 'active' : ''}`}
              onClick={() => setActiveTab('sales')}
            >
              Đơn hàng
            </button>
          </div>
        </div>
        
        <div className="chart-content">
          <div className="chart-bars">
            {revenueData.map((item, index) => {
              const height = activeTab === 'revenue' 
                ? (item.totalRevenue / maxRevenue) * 100
                : (item.totalOrders / maxOrders) * 100
              
              return (
                <div key={index} className="chart-bar-container">
                  <div 
                    className="chart-bar" 
                    style={{ height: `${height}%` }}
                    title={`${formatDate(item.date)}: ${activeTab === 'revenue' ? formatPrice(item.totalRevenue) : item.totalOrders + ' đơn'}`}
                  ></div>
                  <div className="chart-value">
                    {activeTab === 'revenue' ? formatPrice(item.totalRevenue) : item.totalOrders}
                  </div>
                </div>
              )
            })}
          </div>
          
          <div className="chart-labels">
            {revenueData.map((item, index) => (
              <span key={index}>{formatDate(item.date)}</span>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const renderTopProducts = () => {
    if (!topProducts.length) return <div className="no-data">Không có dữ liệu sản phẩm</div>
    
    return (
      <div className="top-products-section">
        <h3>Sản phẩm bán chạy</h3>
        <div className="products-list">
          {topProducts.map((product, index) => (
            <div key={product.productId} className="product-item">
              <div className="product-rank">#{index + 1}</div>
              <div className="product-info">
                <h4>{product.productName}</h4>
                <p>{product.quantitySold} sản phẩm đã bánn</p>
              </div>
              <div className="product-stats">
                <div className="product-revenue">{formatPrice(product.revenue)}</div>
                <div className="product-percentage">{product.percentage.toFixed(1)}%</div>
              </div>
              <div className="product-bar">
                <div 
                  className="product-progress" 
                  style={{ width: `${product.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  const renderSalesAnalytics = () => {
    if (!salesData.length) return <div className="no-data">Không có dữ liệu bán hàng</div>
    
    const totalRevenue = salesData.reduce((sum, item) => sum + item.totalRevenue, 0)
    const totalOrders = salesData.reduce((sum, item) => sum + item.totalOrders, 0)
    const totalProductsSold = salesData.reduce((sum, item) => sum + item.totalProductsSold, 0)
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
    
    return (
      <div className="sales-analytics">
        <h3>Phân tích bán hàng</h3>
        <div className="analytics-grid">
          <div className="analytics-card">
            <div className="card-icon">💰</div>
            <div className="card-content">
              <h4>Tổng doanh thu</h4>
              <p className="card-value">{formatPrice(totalRevenue)}</p>
            </div>
          </div>
          
          <div className="analytics-card">
            <div className="card-icon">📦</div>
            <div className="card-content">
              <h4>Tổng đơn hàng</h4>
              <p className="card-value">{totalOrders}</p>
            </div>
          </div>
          
          <div className="analytics-card">
            <div className="card-icon">🛍️</div>
            <div className="card-content">
              <h4>Sản phẩm đã bán</h4>
              <p className="card-value">{totalProductsSold}</p>
            </div>
          </div>
          
          <div className="analytics-card">
            <div className="card-icon">📊</div>
            <div className="card-content">
              <h4>Giá trị đơn hàng TB</h4>
              <p className="card-value">{formatPrice(averageOrderValue)}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-reports-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải báo cáo...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="admin-reports">
        <div className="reports-header">
          <h2>Báo cáo & Phân tích</h2>
          <div className="reports-controls">
            <div className="date-range">
              <label>Từ ngày:</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              />
            </div>
            <div className="date-range">
              <label>Đến ngày:</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              />
            </div>
            <div className="group-by">
              <label>Nhóm theo:</label>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as 'day' | 'week' | 'month')}
              >
                <option value="day">Ngày</option>
                <option value="week">Tuần</option>
                <option value="month">Tháng</option>
              </select>
            </div>
            <button className="btn-refresh" onClick={fetchReports}>
              🔄 Làm mới
            </button>
          </div>
        </div>

        <div className="reports-content">
          <div className="reports-grid">
            {/* Revenue Chart */}
            <div className="chart-section">
              {renderRevenueChart()}
            </div>

            {/* Top Products */}
            <div className="products-section">
              {renderTopProducts()}
            </div>

            {/* Sales Analytics */}
            <div className="analytics-section">
              {renderSalesAnalytics()}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminReports
