import React, { useState, useEffect, useMemo } from 'react'
import { Product, ProductAttribute, ProductConfiguration } from '@/types'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/context/AuthModalContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { useNavigate } from 'react-router-dom'
import './QuickViewModal.css'

interface QuickViewModalProps {
  isOpen: boolean
  onClose: () => void
  product: Product | null
}

const QuickViewModal: React.FC<QuickViewModalProps> = ({ isOpen, onClose, product }) => {
  const { isLoggedIn } = useAuth()
  const { openAuthModal } = useAuthModal()
  const { addToCart } = useCart()
  const { showSuccess, showError } = useToast()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)
  const [addingToCart, setAddingToCart] = useState(false)
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>({})
  const [productDetails, setProductDetails] = useState<Product | null>(null)

  // Fetch full product details with attributes
  useEffect(() => {
    if (product && isOpen) {
      fetchProductDetails()
    }
  }, [product?.id, isOpen])

  const fetchProductDetails = async () => {
    if (!product) return
    try {
      const response = await fetch(`http://localhost:5000/api/product/${product.id}`)
      if (response.ok) {
        const fullProduct = await response.json()
        setProductDetails(fullProduct)
        // Initialize selected attributes - don't auto-select, require user to choose
        setSelectedAttributes({})
      } else {
        setProductDetails(product)
      }
    } catch (error) {
      console.error('Error fetching product details:', error)
      setProductDetails(product)
    }
  }

  // Group attributes by name (exclude configurations)
  const groupedAttributes = useMemo(() => {
    if (!productDetails?.attributes || productDetails.attributes.length === 0) {
      return {}
    }
    
    // Chỉ lấy attributes thông thường, không lấy configurations
    const regularAttributes = productDetails.attributes.filter(attr => 
      !productDetails.configurations?.some(config => config.name === attr.name)
    )
    
    if (regularAttributes.length === 0) {
      return {}
    }
    
    const grouped: Record<string, ProductAttribute[]> = {}
    regularAttributes.forEach(attr => {
      if (!grouped[attr.name]) {
        grouped[attr.name] = []
      }
      grouped[attr.name].push(attr)
    })
    
    return grouped
  }, [productDetails?.attributes, productDetails?.configurations])

  // Check if all required attributes are selected
  const areAllAttributesSelected = useMemo(() => {
    const attributeNames = Object.keys(groupedAttributes)
    if (attributeNames.length === 0) return true // No attributes required
    return attributeNames.every(name => selectedAttributes[name])
  }, [groupedAttributes, selectedAttributes])

  const handleAttributeSelect = (attributeName: string, value: string) => {
    setSelectedAttributes(prev => ({
      ...prev,
      [attributeName]: value
    }))
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(price)
  }

  const handleAddToCart = async () => {
    if (!product) return

    if (!isLoggedIn) {
      onClose()
      openAuthModal('login')
      return
    }

    // Check if all attributes are selected
    if (Object.keys(groupedAttributes).length > 0 && !areAllAttributesSelected) {
      showError('Vui lòng chọn đầy đủ thuộc tính sản phẩm')
      return
    }

    setAddingToCart(true)
    try {
      const attributesArray = Object.entries(selectedAttributes).map(([name, value]) => ({
        name,
        value
      }))
      
      const success = await addToCart(product.id, quantity, attributesArray)
      if (success) {
        showSuccess(`Đã thêm "${product.name}" vào giỏ hàng!`)
        onClose()
        // Reset selections
        setSelectedAttributes({})
        setQuantity(1)
      } else {
        showError('Không thể thêm sản phẩm vào giỏ hàng')
      }
    } finally {
      setAddingToCart(false)
    }
  }

  const handleBuyNow = () => {
    if (!product) return

    if (!isLoggedIn) {
      onClose()
      openAuthModal('login')
      return
    }

    // Check if all attributes are selected
    if (Object.keys(groupedAttributes).length > 0 && !areAllAttributesSelected) {
      showError('Vui lòng chọn đầy đủ thuộc tính sản phẩm')
      return
    }

    const attributesArray = Object.entries(selectedAttributes).map(([name, value]) => ({
      name,
      value
    }))

    onClose()
    navigate('/checkout', { 
      state: { 
        buyNowProduct: productDetails || product, 
        buyNowQuantity: quantity,
        buyNowAttributes: attributesArray,
        isBuyNow: true 
      } 
    })
  }

  const handleQuantityChange = (newQuantity: number) => {
    if (newQuantity >= 1 && newQuantity <= (product?.stock || 1)) {
      setQuantity(newQuantity)
    }
  }

  if (!isOpen || !product) return null

  const discountPercentage = product.salePrice 
    ? Math.round(((product.price - product.salePrice) / product.price) * 100)
    : 0

  return (
    <div className="quickview-modal-overlay" onClick={onClose}>
      <div className="quickview-modal" onClick={(e) => e.stopPropagation()}>
        <div className="quickview-modal-header">
          <h2>Chi tiết sản phẩm</h2>
          <button className="quickview-modal-close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="quickview-modal-content">
          <div className="quickview-left-column">
            <div className="quickview-product-image">
              <img 
                src={product.imageUrl || '/placeholder-product.jpg'} 
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = '/placeholder-product.jpg'
                }}
              />
              {discountPercentage > 0 && (
                <div className="quickview-discount-badge">
                  -{discountPercentage}%
                </div>
              )}
            </div>

            {/* Product Configurations - bên trái dưới ảnh */}
            {productDetails?.configurations && productDetails.configurations.length > 0 && (
              <div className="quickview-configurations">
                <h4>Cấu hình chi tiết</h4>
                <div className="configurations-list">
                  {productDetails.configurations.map((config, index) => (
                    <div key={index} className="configuration-item">
                      <span className="configuration-name">{config.name}:</span>
                      <span className="configuration-value">{config.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="quickview-product-info">
            <div className="quickview-product-header">
              <h3 className="quickview-product-name">{product.name || 'Tên sản phẩm'}</h3>
              <div className="quickview-product-tags">
                <div className="quickview-product-category">{product.categoryName || 'Không có danh mục'}</div>
                <div className="quickview-product-brand">{product.brand || 'Thương hiệu không xác định'}</div>
              </div>
            </div>

            <div className="quickview-product-pricing">
              <div className="quickview-price-container">
                <span className="quickview-current-price">
                  {formatPrice(product.salePrice ?? product.price)}
                </span>
                {product.salePrice && (
                  <span className="quickview-original-price">
                    {formatPrice(product.price)}
                  </span>
                )}
              </div>
              <div className="quickview-stock">
                Còn {product.stock || 0} sản phẩm
              </div>
              <div className="quickview-weight">
                Trọng lượng: {(product.weight || 0).toLocaleString('vi-VN')}g
              </div>
            </div>

            {/* Product Attributes - cần chọn */}
            {Object.keys(groupedAttributes).length > 0 && (
              <div className="quickview-product-attributes">
                <h4>Chọn thuộc tính</h4>
                {Object.entries(groupedAttributes).map(([attributeName, values]) => (
                  <div key={attributeName} className="attribute-group">
                    <label className="attribute-label">
                      {attributeName}:
                      {!selectedAttributes[attributeName] && (
                        <span className="attribute-required"> *</span>
                      )}
                    </label>
                    <div className="attribute-values">
                      {values.map((attr, index) => (
                        <button
                          key={index}
                          type="button"
                          className={`attribute-value-btn ${selectedAttributes[attributeName] === attr.value ? 'selected' : ''}`}
                          onClick={() => handleAttributeSelect(attributeName, attr.value)}
                        >
                          {attr.value}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {!areAllAttributesSelected && (
                  <p className="attribute-warning">Vui lòng chọn đầy đủ thuộc tính trước khi thêm vào giỏ hàng</p>
                )}
              </div>
            )}

            <div className="quickview-product-description">
              <h4>Mô tả sản phẩm</h4>
              <div 
                className="quickview-description-content"
                dangerouslySetInnerHTML={{ __html: (productDetails || product).description || 'Chưa có mô tả sản phẩm' }}
              />
            </div>

            <div className="quickview-product-actions">
              <div className="quickview-quantity-selector">
                <label>Số lượng:</label>
                <div className="quantity-controls">
                  <button 
                    className="quantity-btn"
                    onClick={() => handleQuantityChange(quantity - 1)}
                    disabled={quantity <= 1}
                  >
                    -
                  </button>
                  <span className="quantity-value">{quantity}</span>
                  <button 
                    className="quantity-btn"
                    onClick={() => handleQuantityChange(quantity + 1)}
                    disabled={quantity >= (product.stock || 0)}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="quickview-action-buttons">
                <button 
                  className="quickview-add-to-cart-btn"
                  onClick={handleAddToCart}
                  disabled={addingToCart || (product.stock || 0) === 0 || !areAllAttributesSelected}
                >
                  {addingToCart ? 'Đang thêm...' : 'Thêm vào giỏ'}
                </button>
                <button 
                  className="quickview-buy-now-btn"
                  onClick={handleBuyNow}
                  disabled={(product.stock || 0) === 0 || !areAllAttributesSelected}
                >
                  Mua ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default QuickViewModal
