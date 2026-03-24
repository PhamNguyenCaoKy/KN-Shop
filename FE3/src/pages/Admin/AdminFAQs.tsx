import React, { useState, useEffect } from 'react'
import AdminLayout from './AdminLayout'
import ConfirmationModal from '@/components/ConfirmationModal/ConfirmationModal'
import './AdminFAQs.css'

interface FAQ {
  id: number
  question: string
  answer: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

const AdminFAQs: React.FC = () => {
  const [faqs, setFaqs] = useState<FAQ[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedFAQ, setSelectedFAQ] = useState<FAQ | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState({
    question: '',
    answer: '',
    isActive: true
  })
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  useEffect(() => {
    fetchFAQs()
  }, [currentPage, searchTerm, statusFilter])

  const fetchFAQs = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        page: currentPage.toString(),
        pageSize: '10',
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter && { isActive: statusFilter })
      })

      const response = await fetch(`http://localhost:5000/api/admin/faqs?${params}`, {
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to fetch FAQs')
      }
      
      const data = await response.json()
      setFaqs(Array.isArray(data.faQs) ? data.faQs : Array.isArray(data) ? data : [])
      setTotalPages(data.totalPages || 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleAddFAQ = () => {
    setSelectedFAQ(null)
    setIsEditing(false)
    setFormData({
      question: '',
      answer: '',
      isActive: true
    })
    setShowModal(true)
  }

  const handleEditFAQ = (faq: FAQ) => {
    setSelectedFAQ(faq)
    setIsEditing(true)
    setFormData({
      question: faq.question,
      answer: faq.answer,
      isActive: faq.isActive
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      const url = isEditing 
        ? `http://localhost:5000/api/admin/faqs/${selectedFAQ?.id}`
        : 'http://localhost:5000/api/admin/faqs'
      
      const method = isEditing ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      })
      
      if (!response.ok) {
        throw new Error(`Failed to ${isEditing ? 'update' : 'create'} FAQ`)
      }
      
      setShowModal(false)
      fetchFAQs()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  const handleToggleStatus = async (faqId: number) => {
    try {
      const response = await fetch(`http://localhost:5000/api/admin/faqs/${faqId}/toggle-status`, {
        method: 'PUT',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to toggle FAQ status')
      }
      
      fetchFAQs()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to toggle FAQ status')
    }
  }

  const handleDeleteFAQ = (faqId: number) => {
    setConfirmDelete(faqId)
  }

  const confirmDeleteFAQ = async () => {
    if (!confirmDelete) return
    
    try {
      const response = await fetch(`http://localhost:5000/api/admin/faqs/${confirmDelete}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete FAQ')
      }
      
      fetchFAQs()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete FAQ')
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
        <div className="admin-faqs-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải danh sách FAQ...</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <ConfirmationModal
        isOpen={confirmDelete !== null}
        title="Xác nhận xóa FAQ"
        message="Bạn có chắc chắn muốn xóa FAQ này?"
        confirmText="Xóa"
        cancelText="Hủy"
        type="danger"
        onConfirm={confirmDeleteFAQ}
        onCancel={() => setConfirmDelete(null)}
      />
      
      <div className="admin-faqs">
        <div className="faqs-header">
          <h2>Quản lý FAQ</h2>
          <div className="faqs-actions">
            <button className="btn-add" onClick={handleAddFAQ}>
              + Thêm FAQ
            </button>
            <div className="search-box">
              <input
                type="text"
                placeholder="Tìm kiếm FAQ..."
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

        <div className="faqs-content">
          <div className="faqs-list">
            <div className="faqs-table">
              <div className="table-header">
                <div className="col-id">ID</div>
                <div className="col-question">Câu hỏi</div>
                <div className="col-answer">Câu trả lời</div>
                <div className="col-status">Trạng thái</div>
                <div className="col-date">Ngày tạo</div>
                <div className="col-actions">Thao tác</div>
              </div>

              <div className="table-body">
                {Array.isArray(faqs) && faqs.map(faq => (
                  <div key={faq.id} className="table-row">
                    <div className="col-id">
                      <span className="faq-id">#{faq.id}</span>
                    </div>
                    <div className="col-question">
                      <span className="faq-question" title={faq.question}>
                        {faq.question.length > 50 ? `${faq.question.substring(0, 50)}...` : faq.question}
                      </span>
                    </div>
                    <div className="col-answer">
                      <span className="faq-answer" title={faq.answer}>
                        {faq.answer.length > 100 ? `${faq.answer.substring(0, 100)}...` : faq.answer}
                      </span>
                    </div>
                    <div className="col-status">
                      <span className={`status-badge ${faq.isActive ? 'active' : 'inactive'}`}>
                        {faq.isActive ? 'Hoạt động' : 'Không hoạt động'}
                      </span>
                    </div>
                    <div className="col-date">
                      <span className="faq-date">{formatDate(faq.createdAt)}</span>
                    </div>
                    <div className="col-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditFAQ(faq)}
                      >
                        Sửa
                      </button>
                      <button
                        className={`btn-toggle ${faq.isActive ? 'deactivate' : 'activate'}`}
                        onClick={() => handleToggleStatus(faq.id)}
                      >
                        {faq.isActive ? 'Ẩn' : 'Hiện'}
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDeleteFAQ(faq.id)}
                      >
                        Xóa
                      </button>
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

          {/* FAQ Modal */}
          {showModal && (
            <div className="faq-modal">
              <div className="modal-overlay" onClick={() => setShowModal(false)}></div>
              <div className="modal-content">
                <div className="modal-header">
                  <h3>{isEditing ? 'Chỉnh sửa FAQ' : 'Thêm FAQ mới'}</h3>
                  <button
                    className="modal-close"
                    onClick={() => setShowModal(false)}
                  >
                    ×
                  </button>
                </div>
                
                <form onSubmit={handleSubmit} className="modal-body">
                  <div className="form-group">
                    <label htmlFor="question">Câu hỏi:</label>
                    <input
                      type="text"
                      id="question"
                      value={formData.question}
                      onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label htmlFor="answer">Câu trả lời:</label>
                    <textarea
                      id="answer"
                      value={formData.answer}
                      onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                      rows={6}
                      required
                    />
                  </div>
                  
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
          )}
        </div>
      </div>
    </AdminLayout>
  )
}

export default AdminFAQs
