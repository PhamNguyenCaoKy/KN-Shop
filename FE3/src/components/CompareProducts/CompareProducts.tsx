import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useCompare } from '@/context/CompareContext'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import './CompareProducts.css'
import '@/styles/ProductCardShared.css'

interface CompareProductsProps {
  isOpen: boolean
  onClose: () => void
}

const CompareProducts: React.FC<CompareProductsProps> = ({ isOpen, onClose }) => {
  const { compareProducts, removeFromCompare, clearCompare } = useCompare()
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { addToCart } = useCart()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()

  if (!isOpen) return null

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const calculateDiscount = (price: number, salePrice?: number) => {
    if (!salePrice || salePrice >= price) return 0
    return Math.round(((price - salePrice) / price) * 100)
  }

  const handleAddToCart = async (productId: number) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }

    try {
      const success = await addToCart(productId, 1)
      if (success) {
        showSuccess('Đã thêm vào giỏ hàng')
      } else {
        showError('Không thể thêm vào giỏ hàng')
      }
    } catch (error) {
      showError('Có lỗi xảy ra')
    }
  }

  const handleBuyNow = (productId: number) => {
    if (!isLoggedIn) {
      openAuthModal('login')
      return
    }
    navigate(`/products?productId=${productId}`)
  }

  // Get all unique configuration attributes from all products for comparison
  // Chỉ so sánh các cấu hình chi tiết, không so sánh các thông tin khác
  const getComparisonAttributes = () => {
    // Lấy tất cả các tên cấu hình từ tất cả sản phẩm
    const configNames = new Set<string>()
    compareProducts.forEach(product => {
      if (product.configurations && product.configurations.length > 0) {
        product.configurations.forEach(config => {
          if (config.name) {
            configNames.add(config.name)
          }
        })
      }
    })
    
    // Convert to array - chỉ trả về các cấu hình
    const configAttributes = Array.from(configNames).map(name => ({
      key: name,
      label: name,
      isConfig: true
    }))
    
    return configAttributes
  }
  
  const getConfigValue = (product: any, configName: string) => {
    if (product.configurations && product.configurations.length > 0) {
      const config = product.configurations.find((c: any) => c.name === configName)
      return config ? config.value : '-'
    }
    return '-'
  }

  const getValue = (product: any, key: string) => {
    // Handle configurations (for electronics)
    return getConfigValue(product, key)
  }

  return (
    <div className="compare-overlay" onClick={onClose}>
      <div className="compare-modal" onClick={(e) => e.stopPropagation()}>
        <div className="compare-header">
          <h2>So sánh sản phẩm ({compareProducts.length}/4)</h2>
          <div className="compare-header-actions">
            <button className="btn-clear" onClick={clearCompare}>
              Xóa tất cả
            </button>
            <button className="btn-close" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {compareProducts.length === 0 ? (
          <div className="compare-empty">
            <p>Chưa có sản phẩm nào để so sánh</p>
            <button className="btn-primary" onClick={onClose}>
              Đóng
            </button>
          </div>
        ) : (
          <div className="compare-content">
            {getComparisonAttributes().length === 0 ? (
              <div className="compare-empty">
                <p>Các sản phẩm này chưa có cấu hình chi tiết để so sánh</p>
                <button className="btn-primary" onClick={onClose}>
                  Đóng
                </button>
              </div>
            ) : (
              <div className="compare-table-wrapper">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th className="compare-attribute-col">Cấu hình</th>
                      {compareProducts.map((product) => (
                        <th key={product.id} className="compare-product-col">
                          <div className="compare-product-card">
                            <div className="compare-product-image">
                              <img
                                src={product.imageUrl || '/placeholder-product.jpg'}
                                alt={product.name}
                                onClick={() => navigate(`/products?productId=${product.id}`)}
                                onError={(e) => {
                                  e.currentTarget.src = '/placeholder-product.jpg'
                                }}
                              />
                              <button
                                className="compare-remove-btn"
                                onClick={() => removeFromCompare(product.id)}
                                title="Xóa khỏi so sánh"
                              >
                                ✕
                              </button>
                            </div>
                            <h3 className="compare-product-name">{product.name}</h3>
                            <div className="compare-product-price">
                              <span className="current-price">
                                {formatPrice(product.salePrice ?? product.price)}
                              </span>
                              {product.salePrice && (
                                <span className="original-price">
                                  {formatPrice(product.price)}
                                </span>
                              )}
                            </div>
                            <div className="compare-product-actions">
                              <button
                                className="btn-add-cart-small"
                                onClick={() => handleAddToCart(product.id)}
                                disabled={product.stock === 0}
                              >
                                🛒
                              </button>
                              <button
                                className="btn-buy-now-small"
                                onClick={() => handleBuyNow(product.id)}
                                disabled={product.stock === 0}
                              >
                                Mua ngay
                              </button>
                            </div>
                          </div>
                        </th>
                      ))}
                      {/* Fill empty columns */}
                      {Array.from({ length: 4 - compareProducts.length }).map((_, index) => (
                        <th key={`empty-${index}`} className="compare-product-col empty">
                          <div className="compare-empty-slot">
                            <span>Thêm sản phẩm</span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {getComparisonAttributes().map((attr) => (
                      <tr key={attr.key}>
                        <td className="compare-attribute-label">{attr.label}</td>
                        {compareProducts.map((product) => (
                          <td key={product.id} className="compare-value">
                            {getValue(product, attr.key)}
                          </td>
                        ))}
                        {/* Fill empty cells */}
                        {Array.from({ length: 4 - compareProducts.length }).map((_, index) => (
                          <td key={`empty-${index}`} className="compare-value empty">-</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default CompareProducts

