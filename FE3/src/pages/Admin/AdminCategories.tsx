import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import Portal from '@/components/Portal/Portal'
import './AdminCategories.css'

interface Category {
  id: number
  name: string
  description: string
  imageUrl?: string
  parentId?: number
  parentName?: string
  isActive: boolean
  isElectronics?: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  children?: Category[]
}

const AdminCategories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [viewCategory, setViewCategory] = useState<Category | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [showTreeView, setShowTreeView] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    imageUrl: '',
    parentId: null as number | null,
    isActive: true,
    isElectronics: false
  })
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  useEffect(() => {
    fetchCategories()
  }, [currentPage, debouncedSearchTerm, statusFilter, showTreeView])

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 500)
    
    return () => clearTimeout(timer)
  }, [searchTerm])

  const fetchCategories = async () => {
    try {
      setLoading(true)
      const url = showTreeView 
        ? 'http://localhost:5000/api/admin/category/tree'
        : 'http://localhost:5000/api/admin/category'
      
      const response = await fetch(url, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch categories')
      }
      
      const data = await response.json()
      
      // Handle different response formats based on API documentation
      if (showTreeView) {
        // Tree view response: { categories: [...] }
        setCategories(data.categories || [])
        setTotalPages(1) // Tree view doesn't need pagination
      } else {
        // List view response: array directly
        if (Array.isArray(data)) {
          setCategories(data)
          setTotalPages(1)
        } else if (data.categories && Array.isArray(data.categories)) {
          setCategories(data.categories)
          setTotalPages(data.totalPages || 1)
        } else {
          setCategories([])
          setTotalPages(1)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleAddCategory = () => {
    setSelectedCategory(null)
    setIsEditing(false)
    setFormData({
      name: '',
      description: '',
      imageUrl: '',
      parentId: null,
      isActive: true,
      isElectronics: false
    })
    setShowModal(true)
  }

  const handleEditCategory = (category: Category) => {
    setSelectedCategory(category)
    setIsEditing(true)
    setFormData({
      name: category.name,
      description: category.description,
      imageUrl: category.imageUrl || '',
      parentId: category.parentId || null,
      isActive: category.isActive,
      isElectronics: category.isElectronics || false
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = isEditing 
        ? `http://localhost:5000/api/admin/category/${selectedCategory?.id}`
        : 'http://localhost:5000/api/admin/category'
      
      const method = isEditing ? 'PUT' : 'POST'
      
      // Prepare request body based on API documentation
      const requestBody = isEditing 
        ? {
            name: formData.name,
            description: formData.description,
            imageUrl: formData.imageUrl,
            parentId: formData.parentId,
            isActive: formData.isActive,
            isElectronics: formData.isElectronics
          }
        : {
            name: formData.name,
            description: formData.description,
            imageUrl: formData.imageUrl,
            parentId: formData.parentId,
            isElectronics: formData.isElectronics
          }
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(requestBody)
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || `Failed to ${isEditing ? 'update' : 'create'} category`)
      }
      
      setShowModal(false)
      fetchCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  const handleToggleStatus = async (categoryId: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/category/${categoryId}/toggle-status`, {
        method: 'PATCH',
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to toggle category status')
      }
      
      fetchCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle category status')
    }
  }

  const handleDeleteCategory = (categoryId: number) => {
    setConfirmDelete(categoryId)
  }

  const confirmDeleteCategory = async () => {
    if (!confirmDelete) return
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/category/${confirmDelete}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Failed to delete category')
      }
      
      fetchCategories()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category')
    } finally {
      setConfirmDelete(null)
    }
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
        <div className="admin-categories-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách danh mục...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <ConfirmationModal
        isOpen={confirmDelete !== null}
        title="Xác nhận xóa danh mục"
        message="Bạn có chắc chắn muốn xóa danh mục này?"
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={confirmDeleteCategory}
        onCancel={() => setConfirmDelete(null)}
      />
      
      <div className="admin-categories">
        <div className="categories-header">
          <h2>Quản lý danh mục</h2>
          <div className="categories-actions">
            <button className="btn-add" onClick={handleAddCategory}>
              + Thêm danh mục
            </button>
            <button 
              className={`btn-toggle-view ${showTreeView ? 'active' : ''}`}
              onClick={() => setShowTreeView(!showTreeView)}
            >
              {showTreeView ? '📋 Danh sách' : '🌳 Cây danh mục'}
            </button>
            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm kiếm danh mục..."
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

        <div className="categories-content">
          <div className="categories-list">
            <div className="categories-table">
              <div className="table-header">
                <div className="col-id">ID</div>
                <div className="col-name">Tên danh mục</div>
                <div className="col-description">Mô tả</div>
                <div className="col-parent">Danh mục cha</div>
                <div className="col-status">Trạng thái</div>
                <div className="col-date">Ngày tạo</div>
              </div>

              <div className="table-body">
                {Array.isArray(categories) && categories.map(category => (
                  <div key={category.id} className="table-row">
                    <div className="col-id">
                      <span className="category-id">#{category.id}</span>
                    </div>
                    <div className="col-name">
                      <span className="category-name">{category.name}</span>
                    </div>
                    <div className="col-description">
                      <span className="category-description" title={category.description}>
                        {category.description.length > 50 ? `${category.description.substring(0, 50)}...` : category.description}
                      </span>
                    </div>
                    <div className="col-parent">
                      <span className="parent-name">
                        {category.parentName || 'Không có'}
                      </span>
                    </div>
                    <div className="col-status">
                      <span className={`status-badge ${category.isActive ? 'active' : 'inactive'}`}>
                        {category.isActive ? 'Hoạt động' : 'Không hoạt động'}
                      </span>
                    </div>
                    <div className="col-date">
                      <span className="category-date">{formatDate(category.createdAt)}</span>
                      <div className="actions-row">
                        <button
                          className="btn-view"
                          onClick={() => setViewCategory(category)}
                        >
                          Xem
                        </button>
                        <button
                          className="btn-edit"
                          onClick={() => handleEditCategory(category)}
                        >
                          Sửa
                        </button>
                        <button
                          className={`btn-toggle ${category.isActive ? 'deactivate' : 'activate'}`}
                          onClick={() => handleToggleStatus(category.id)}
                        >
                          {category.isActive ? 'Ẩn' : 'Hiện'}
                        </button>
                        <button
                          className="btn-delete"
                          onClick={() => handleDeleteCategory(category.id)}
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

          {/* Category Detail Modal */}
          {viewCategory && (
            <div className="category-detail-modal">
              <div className="modal-overlay" onClick={() => setViewCategory(null)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>Chi tiết danh mục #{viewCategory.id}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setViewCategory(null)}
                  >
                    ×
                  </button>
                </div>
                
                <div className="modal-body">
                  <div className="category-info-grid">
                    <div className="info-section">
                      <h4>Thông tin cơ bản</h4>
                      <div className="info-item">
                        <span className="label">ID:</span>
                        <span className="value">#{viewCategory.id}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Tên danh mục:</span>
                        <span className="value">{viewCategory.name}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Mô tả:</span>
                        <span className="value">{viewCategory.description}</span>
                      </div>
                    </div>

                    <div className="info-section">
                      <h4>Thông tin hệ thống</h4>
                      <div className="info-item">
                        <span className="label">Trạng thái:</span>
                        <span className={`value status ${viewCategory.isActive ? 'active' : 'inactive'}`}>
                          {viewCategory.isActive ? 'Hoạt động' : 'Không hoạt động'}
                        </span>
                      </div>
                      <div className="info-item">
                        <span className="label">Ngày tạo:</span>
                        <span className="value">{formatDate(viewCategory.createdAt)}</span>
                      </div>
                      <div className="info-item">
                        <span className="label">Cập nhật lần cuối:</span>
                        <span className="value">{formatDate(viewCategory.updatedAt)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Category Modal */}
          {showModal && (
            <Portal>
            <div className="category-modal">
              <div className="modal-overlay" onClick={() => setShowModal(false)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>{isEditing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setShowModal(false)}
                  >
                    ×
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="modal-body">
                  <div className="form-group">
                    <label htmlFor="name">Tên danh mục:</label>
                    <input
                      type="text"
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      maxLength={100}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="description">Mô tả:</label>
                    <textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={4}
                      maxLength={500}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="imageUrl">URL hình ảnh:</label>
                    <input
                      type="url"
                      id="imageUrl"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      maxLength={200}
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="parentId">Danh mục cha:</label>
                    <select
                      id="parentId"
                      value={formData.parentId || ''}
                      onChange={(e) => setFormData({ ...formData, parentId: e.target.value ? parseInt(e.target.value) : null })}
                    >
                      <option value="">Không có danh mục cha</option>
                      {categories.filter(cat => cat.id !== selectedCategory?.id).map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.isElectronics}
                        onChange={(e) => setFormData({ ...formData, isElectronics: e.target.checked })}
                      />
                      <span className="checkmark"></span>
                      Là danh mục điện tử
                    </label>
                  </div>
                  
                  {isEditing && (
                    <div className="form-group">
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={formData.isActive}
                          onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        />
                        <span className="checkmark"></span>
                        Hoạt động
                      </label>
                    </div>
                  )}
                  
                  <div className="form-actions">
                    <button type="button" onClick={() => setShowModal(false)}>
                      Hủy
                    </button>
                    <button type="submit">
                      {isEditing ? 'Cập nhật' : 'Thêm'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
            </Portal>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminCategories
