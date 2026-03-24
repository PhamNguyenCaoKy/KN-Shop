import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import AdminLayout from './AdminLayout'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import { Category, ProductAttribute, ProductConfiguration } from '@/types'
import './AdminProducts.css'

interface Product {
  id: number
  name: string
  description: string
  price: number
  salePrice?: number
  sku: string
  stock: number
  imageUrl: string
  isActive: boolean
  isFeatured: boolean
  categoryId: number
  categoryName : string
  brand?: string
  weight?: number
  unit?: string
  createdAt: string
  updatedAt: string
  attributes?: ProductAttribute[]
  configurations?: ProductConfiguration[]
}



const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [, setError] = useState<string | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: 0,
    salePrice: 0,
    sku: '',
    stock: 0,
    imageUrl: '',
    categoryId: 0,
    categoryName: '',
    brand: '',
    weight: 0,
    unit: '',
    isActive: true,
    isFeatured: false,
    attributes: [] as ProductAttribute[],
    configurations: [] as ProductConfiguration[] // Cấu hình chi tiết cho thiết bị điện tử
  })
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  useEffect(() => {
    fetchProducts()
    fetchCategories()
  }, [currentPage, searchTerm, categoryFilter, statusFilter])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: '10',
        ...(searchTerm && { search: searchTerm }),
        ...(categoryFilter && { categoryId: categoryFilter }),
        ...(statusFilter && { isActive: statusFilter })
      })

       const response = await fetch(`http://localhost:5000/api/admin/product?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch products')
      }
      
      const data = await response.json()
      setProducts(data.products || data)
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/product/categories/tree')
      if (response.ok) {
        const data = await response.json()
        const categoriesData = Array.isArray(data) ? data : (data.categories || [])
        setCategories(categoriesData)
      }
    } catch (err) {
      console.error('Error fetching categories:', err)
    }
  }

  const getAllCategoriesFlat = (categories: Category[]): Category[] => {
    let result: Category[] = []
    categories.forEach(cat => {
      result.push(cat)
      if (cat.children && cat.children.length > 0) {
        result = result.concat(getAllCategoriesFlat(cat.children))
      }
    })
    return result
  }

  // Lấy category hiện tại từ formData
  const getCurrentCategory = (): Category | undefined => {
    if (!formData.categoryId) return undefined
    return getAllCategoriesFlat(categories).find(c => c.id === formData.categoryId)
  }

  // Kiểm tra xem category hiện tại có phải là điện tử không
  const isCurrentCategoryElectronics = (): boolean => {
    const currentCategory = getCurrentCategory()
    return currentCategory?.isElectronics || false
  }

  // Các trường cấu hình mẫu cho thiết bị điện tử
  const defaultElectronicsConfigs = [
    { name: 'CPU', value: '' },
    { name: 'RAM', value: '' },
    { name: 'Ổ cứng', value: '' },
    { name: 'Màn hình', value: '' },
    { name: 'Pin', value: '' },
    { name: 'Camera', value: '' },
    { name: 'Hệ điều hành', value: '' },
    { name: 'Kết nối', value: '' }
  ]

  const handleCreateProduct = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      salePrice: 0,
      sku: '',
      stock: 0,
      imageUrl: '',
      categoryId: 0,
      categoryName: '',
      brand: '',
      weight: 0,
      unit: '',
      isActive: true,
      isFeatured: false,
      attributes: [],
      configurations: []
    })
    setImageFile(null)
    setImagePreview(null)
    setIsEditing(false)
    setShowModal(true)
  }

  const handleEditProduct = async (product: Product) => {
    // Fetch full product with attributes
    try {
      const response = await fetch(`http://localhost:5000/api/admin/product/${product.id}`, {
        credentials: 'include'
      })
      if (response.ok) {
        const fullProduct = await response.json()
        console.log('[AdminProducts] Full product data:', fullProduct)
        console.log('[AdminProducts] Configurations:', fullProduct.configurations)
        
        setFormData({
          name: fullProduct.name || product.name,
          description: fullProduct.description || product.description,
          price: fullProduct.price || product.price,
          salePrice: fullProduct.salePrice || 0,
          sku: fullProduct.sku || product.sku,
          stock: fullProduct.stock || product.stock,
          imageUrl: fullProduct.imageUrl || product.imageUrl,
          categoryId: fullProduct.categoryId || product.categoryId,
          categoryName: fullProduct.categoryName || product.categoryName,
          brand: fullProduct.brand || '',
          weight: fullProduct.weight || 0,
          unit: fullProduct.unit || '',
          isActive: fullProduct.isActive !== undefined ? fullProduct.isActive : product.isActive,
          isFeatured: fullProduct.isFeatured !== undefined ? fullProduct.isFeatured : product.isFeatured,
          attributes: fullProduct.attributes || product.attributes || [],
          configurations: fullProduct.configurations || (fullProduct.Configurations || [])
        })
      } else {
        // Fallback to basic product data
        setFormData({
          name: product.name,
          description: product.description,
          price: product.price,
          salePrice: product.salePrice || 0,
          sku: product.sku,
          stock: product.stock,
          imageUrl: product.imageUrl,
          categoryId: product.categoryId,
          categoryName: product.categoryName,
          brand: product.brand || '',
          weight: product.weight || 0,
          unit: product.unit || '',
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          attributes: product.attributes || [],
          configurations: (product as any).configurations || []
        })
      }
    } catch (error) {
      // Fallback to basic product data
        setFormData({
          name: product.name,
          description: product.description,
          price: product.price,
          salePrice: product.salePrice || 0,
          sku: product.sku,
          stock: product.stock,
          imageUrl: product.imageUrl,
          categoryId: product.categoryId,
          categoryName: product.categoryName,
          brand: product.brand || '',
          weight: product.weight || 0,
          unit: product.unit || '',
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          attributes: product.attributes || [],
          configurations: (product as any).configurations || []
        })
    }
    setImageFile(null)
    setImagePreview(product.imageUrl || null)
    setIsEditing(true)
    setSelectedProduct(product)
    setShowModal(true)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Vui lòng chọn file ảnh')
        return
      }
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Kích thước file không được vượt quá 5MB')
        return
      }
      setImageFile(file)
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setUploadingImage(true)
      const formData = new FormData()
      formData.append('file', file)
      
      const response = await fetch('http://localhost:5000/api/upload/image', {
        method: 'POST',
        credentials: 'include',
        body: formData
      })
      
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Upload ảnh thất bại')
      }
      
      const data = await response.json()
      return data.url
    } catch (error) {
      console.error('Error uploading image:', error)
      throw error
    } finally {
      setUploadingImage(false)
    }
  }

  const handleAddAttribute = () => {
    setFormData({
      ...formData,
      attributes: [...formData.attributes, { name: '', value: '' }]
    })
  }

  const handleRemoveAttribute = (index: number) => {
    setFormData({
      ...formData,
      attributes: formData.attributes.filter((_, i) => i !== index)
    })
  }

  const handleAttributeChange = (index: number, field: 'name' | 'value', value: string) => {
    const updatedAttributes = [...formData.attributes]
    updatedAttributes[index] = {
      ...updatedAttributes[index],
      [field]: value
    }
    setFormData({
      ...formData,
      attributes: updatedAttributes
    })
  }

  const handleAddConfiguration = () => {
    setFormData({
      ...formData,
      configurations: [...formData.configurations, { name: '', value: '' }]
    })
  }

  const handleRemoveConfiguration = (index: number) => {
    setFormData({
      ...formData,
      configurations: formData.configurations.filter((_, i) => i !== index)
    })
  }

  const handleConfigurationChange = (index: number, field: 'name' | 'value', value: string) => {
    const updatedConfigurations = [...formData.configurations]
    updatedConfigurations[index] = {
      ...updatedConfigurations[index],
      [field]: value
    }
    setFormData({
      ...formData,
      configurations: updatedConfigurations
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      let imageUrl = formData.imageUrl
      
      // Upload image if a new file is selected
      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile)
        if (!uploadedUrl) {
          throw new Error('Không thể upload ảnh')
        }
        imageUrl = uploadedUrl
      }
      
      const url = isEditing
        ? `http://localhost:5000/api/admin/product/${selectedProduct?.id}`
        : 'http://localhost:5000/api/admin/product'

      const method = isEditing ? 'PUT' : 'POST'
      
      // Filter out empty attributes
      const attributesToSend = formData.attributes.filter(attr => attr.name.trim() && attr.value.trim())
      
      // Filter out empty configurations
      const configurationsToSend = formData.configurations.filter(config => config.name.trim() && config.value.trim())
      
      const payload: any = {
        ...formData,
        imageUrl: imageUrl || undefined,
        brand: formData.brand.trim() || undefined,
        weight: formData.weight > 0 ? formData.weight : undefined,
        unit: formData.unit.trim() || undefined
      }
      
      // Always include attributes and configurations in payload (even if empty array)
      // Backend will handle null/empty arrays appropriately
      if (isEditing) {
        // When editing, always send attributes and configurations (even if empty)
        payload.attributes = attributesToSend
        payload.configurations = configurationsToSend
      } else {
        // When creating, only send if not empty
        payload.attributes = attributesToSend.length > 0 ? attributesToSend : undefined
        payload.configurations = configurationsToSend.length > 0 ? configurationsToSend : undefined
      }
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }))
        throw new Error(errorData.message || `Failed to ${isEditing ? 'update' : 'create'} product`)
      }
      
      setShowModal(false)
      setImageFile(null)
      setImagePreview(null)
      fetchProducts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  const handleDeleteProduct = (productId: number) => {
    setConfirmDelete(productId)
  }

  const confirmDeleteProduct = async () => {
    if (!confirmDelete) return
    
    try {
       const response = await fetch(`http://localhost:5000/api/admin/product/${confirmDelete}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete product')
      }
      
      fetchProducts()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product')
    } finally {
      setConfirmDelete(null)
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
      day: '2-digit'
    })
  }

  const statusOptions = [
    { value: '', label: 'Tất cả trạng thái' },
    { value: 'true', label: 'Hoạt động' },
    { value: 'false', label: 'Không hoạt động' }
  ]

  if (loading) {
    return (
      <AdminLayout>
        <div className="admin-products-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách sản phẩm...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <ConfirmationModal
        isOpen={confirmDelete !== null}
        title="Xác nhận xóa sản phẩm"
        message="Bạn có chắc chắn muốn xóa sản phẩm này?"
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={confirmDeleteProduct}
        onCancel={() => setConfirmDelete(null)}
      />
      
      <div className="admin-products">
        <div className="products-header">
          <h2>Quản lý sản phẩm</h2>
          <div className="products-actions">
            <button className="btn-create" onClick={handleCreateProduct}>
              + Thêm sản phẩm
            </button>
            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm kiếm sản phẩm..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="search-icon">🔍</span>
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="category-filter"
            >
              <option value="">Tất cả danh mục</option>
              {getAllCategoriesFlat(categories).map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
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

        <div className="products-content">
          <div className="products-list">
            <div className="products-table">
              <div className="table-header">
                <div className="col-product">Sản phẩm</div>
                <div className="col-category">Danh mục</div>
                <div className="col-price">Giá</div>
                <div className="col-stock">Tồn kho</div>
                <div className="col-status">Trạng thái</div>
                <div className="col-date">Ngày tạo</div>
              </div>

              <div className="table-body">
                {products.map(product => (
                  <div key={product.id} className="table-row">
                    <div className="col-product">
                      <div className="product-info">
                        <div className="product-image">
                          <img src={product.imageUrl} alt={product.name} />
                        </div>
                        <div className="product-details">
                          <span className="product-name" title={product.name}>{product.name}</span>
                          <span className="product-sku" title={product.sku}>{product.sku}</span>
                          {product.isFeatured && (
                            <span className="featured-badge">Nổi bật</span>
                          )}
                        </div>
                      </div>
                    </div>
                     <div className="col-category">
                       <span className="category-name">{product.categoryName || 'Không có danh mục'}</span>
                     </div>
                    <div className="col-price">
                      <div className="price-info">
                        {product.salePrice && product.salePrice < product.price ? (
                          <>
                            <span className="sale-price">{formatPrice(product.salePrice)}</span>
                            <span className="original-price">{formatPrice(product.price)}</span>
                          </>
                        ) : (
                          <span className="price">{formatPrice(product.price)}</span>
                        )}
                      </div>
                    </div>
                    <div className="col-stock">
                      <span className={`stock ${product.stock > 0 ? 'in-stock' : 'out-of-stock'}`}>
                        {product.stock}
                      </span>
                    </div>
                    <div className="col-status">
                      <span className={`status-badge ${product.isActive ? 'active' : 'inactive'}`}>
                        {product.isActive ? 'Hoạt động' : 'Không hoạt động'}
                      </span>
                    </div>
                    <div className="col-date">
                      <span className="product-date">{formatDate(product.createdAt)}</span>
                      <div className="col-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditProduct(product)}
                      >
                        Sửa
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteProduct(product.id)}
                      >
                        Xóa
                      </button>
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

          {/* Product Form Modal - Using Portal */}
          {showModal && createPortal(
            <div className="product-modal">
              <div className="modal-overlay" onClick={() => setShowModal(false)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>{isEditing ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setShowModal(false)}
                  >
                    ×
                  </button>
                </div>
                
                <form className="modal-body" onSubmit={handleSubmit}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label>Tên sản phẩm *</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>SKU *</label>
                      <input
                        type="text"
                        value={formData.sku}
                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                        required
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Danh mục *</label>
                      <select
                        value={formData.categoryId || ''}
                        onChange={(e) => {
                          const categoryId = parseInt(e.target.value)
                          const selectedCategory = getAllCategoriesFlat(categories).find(c => c.id === categoryId)
                          const categoryName = selectedCategory?.name || ''
                          const isElectronics = selectedCategory?.isElectronics || false
                          
                          // Nếu là thiết bị điện tử và chưa có cấu hình, khởi tạo với các trường mẫu
                          let newConfigurations = formData.configurations
                          if (isElectronics && formData.configurations.length === 0 && !isEditing) {
                            // Chỉ thêm mẫu khi tạo mới và chưa có cấu hình
                            newConfigurations = defaultElectronicsConfigs.map(config => ({ ...config }))
                          } else if (!isElectronics && !isEditing) {
                            // Chỉ clear khi tạo mới, không clear khi đang edit
                            newConfigurations = []
                          }
                          // Khi đang edit, giữ nguyên configurations hiện tại
                          
                          setFormData({ 
                            ...formData, 
                            categoryId: categoryId || 0,
                            categoryName: categoryName,
                            configurations: newConfigurations
                          })
                        }}
                        required
                      >
                        <option value="">Chọn danh mục</option>
                        {getAllCategoriesFlat(categories).map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group">
                      <label>Giá gốc *</label>
                      <input
                        type="number"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                        required
                        min="0"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Giá khuyến mãi</label>
                      <input
                        type="number"
                        value={formData.salePrice}
                        onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) })}
                        min="0"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Số lượng tồn kho *</label>
                      <input
                        type="number"
                        value={formData.stock}
                        onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
                        required
                        min="0"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Thương hiệu</label>
                      <input
                        type="text"
                        value={formData.brand}
                        onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                        placeholder="Nhập tên thương hiệu (tùy chọn)"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Trọng lượng</label>
                      <input
                        type="number"
                        value={formData.weight}
                        onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })}
                        min="0"
                        step="0.01"
                        placeholder="0"
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Đơn vị</label>
                      <input
                        type="text"
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                        placeholder="VD: g, kg, ml, l (tùy chọn)"
                      />
                    </div>
                    
                    <div className="form-group full-width">
                      <label>Mô tả</label>
                      <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={3}
                      />
                    </div>
                    
                    <div className="form-group full-width">
                      <label>Hình ảnh sản phẩm</label>
                      <div className="image-upload-container">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="image-file-input"
                          id="product-image-upload"
                        />
                        <label htmlFor="product-image-upload" className="image-upload-label">
                          {imagePreview ? (
                            <div className="image-preview-wrapper">
                              <img src={imagePreview} alt="Preview" className="image-preview" />
                              <div className="image-preview-overlay">
                                <span>Thay đổi ảnh</span>
                              </div>
                            </div>
                          ) : (
                            <div className="image-upload-placeholder">
                              <span>📷</span>
                              <span>Chọn ảnh hoặc kéo thả vào đây</span>
                              <span className="image-upload-hint">PNG, JPG, WEBP (tối đa 5MB)</span>
                            </div>
                          )}
                        </label>
                        {uploadingImage && (
                          <div className="uploading-overlay">
                            <div className="uploading-spinner"></div>
                            <span>Đang upload...</span>
                          </div>
                        )}
                      </div>
                      {!imagePreview && formData.imageUrl && (
                        <p className="current-image-note">Ảnh hiện tại: {formData.imageUrl}</p>
                      )}
                    </div>
                    
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={formData.isActive}
                          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        />
                        Hoạt động
                      </label>
                    </div>
                    
                    <div className="form-group">
                      <label>
                        <input
                          type="checkbox"
                          checked={formData.isFeatured}
                          onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                        />
                        Sản phẩm nổi bật
                      </label>
                    </div>
                  </div>

                  {/* Cấu hình chi tiết cho thiết bị điện tử */}
                  {isCurrentCategoryElectronics() && (
                    <div className="form-section config-section">
                      <div className="form-section-header">
                        <h3>⚙️ Cấu hình chi tiết (Thiết bị điện tử)</h3>
                        <button 
                          type="button" 
                          className="btn-add-attribute"
                          onClick={handleAddConfiguration}
                        >
                          + Thêm cấu hình
                        </button>
                      </div>
                      <div className="attributes-list">
                        {formData.configurations.map((config, index) => (
                          <div key={index} className="attribute-item config-item">
                            <input
                              type="text"
                              placeholder="Tên cấu hình (VD: CPU, RAM, Ổ cứng)"
                              value={config.name}
                              onChange={(e) => handleConfigurationChange(index, 'name', e.target.value)}
                              className="attribute-name"
                            />
                            <input
                              type="text"
                              placeholder="Giá trị (VD: Snapdragon 8 Gen 2, 8GB, 256GB)"
                              value={config.value}
                              onChange={(e) => handleConfigurationChange(index, 'value', e.target.value)}
                              className="attribute-value"
                            />
                            <button
                              type="button"
                              className="btn-remove-attribute"
                              onClick={() => handleRemoveConfiguration(index)}
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                        {formData.configurations.length === 0 && (
                          <p className="no-attributes">Chưa có cấu hình. Click "Thêm cấu hình" để thêm.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Product Attributes Section */}
                  <div className="form-section">
                    <div className="form-section-header">
                      <h3>Thuộc tính sản phẩm</h3>
                      <button 
                        type="button" 
                        className="btn-add-attribute"
                        onClick={handleAddAttribute}
                      >
                        + Thêm thuộc tính
                      </button>
                    </div>
                    <div className="attributes-list">
                      {formData.attributes.map((attr, index) => (
                        <div key={index} className="attribute-item">
                          <input
                            type="text"
                            placeholder="Tên thuộc tính (VD: Size, Color, RAM, Storage)"
                            value={attr.name}
                            onChange={(e) => handleAttributeChange(index, 'name', e.target.value)}
                            className="attribute-name"
                          />
                          <input
                            type="text"
                            placeholder="Giá trị (VD: S, Đỏ, 8GB, 256GB)"
                            value={attr.value}
                            onChange={(e) => handleAttributeChange(index, 'value', e.target.value)}
                            className="attribute-value"
                          />
                          <button
                            type="button"
                            className="btn-remove-attribute"
                            onClick={() => handleRemoveAttribute(index)}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      {formData.attributes.length === 0 && (
                        <p className="no-attributes">Chưa có thuộc tính. Click "Thêm thuộc tính" để thêm.</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="modal-actions">
                    <button type="button" className="btn-cancel" onClick={() => setShowModal(false)}>
                      Hủy
                    </button>
                    <button type="submit" className="btn-save">
                      {isEditing ? 'Cập nhật' : 'Tạo mới'}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminProducts
