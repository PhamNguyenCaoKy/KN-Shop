import React, { useState, useEffect } from 'react'
import './FAQ.css'

interface FAQItem {
  id: number
  question: string
  answer: string
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

const FAQ: React.FC = () => {
  const [faqs, setFaqs] = useState<FAQItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set())

  useEffect(() => {
    fetchFAQs()
  }, [])

  const fetchFAQs = async () => {
    try {
      setLoading(true)
      const response = await fetch('http://localhost:5000/api/faq', {
        credentials: 'include'
      })

      if (!response.ok) {
        throw new Error('Không thể tải FAQ')
      }

      const data = await response.json()
      setFaqs(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra')
    } finally {
      setLoading(false)
    }
  }

  const toggleExpanded = (id: number) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }


  if (loading) {
    return (
      <div className="faq-container">
        <div className="faq-loading">
          <div className="loading-spinner"></div>
          <p>Đang tải FAQ...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="faq-container">
        <div className="faq-error">
          <div className="error-icon">❌</div>
          <h3>Lỗi tải FAQ</h3>
          <p>{error}</p>
          <button onClick={fetchFAQs} className="retry-btn">
            Thử lại
          </button>
        </div>
      </div>
    )
  }

  // Split FAQs into two columns
  const midPoint = Math.ceil(faqs.length / 2)
  const leftColumnFAQs = faqs.slice(0, midPoint)
  const rightColumnFAQs = faqs.slice(midPoint)

  return (
    <div className="faq-container">
      <div className="faq-header">
        <div className="faq-tag">FAQ</div>
        <h1 className="faq-title">Frequently Asked Questions</h1>
        <p className="faq-description">
          Tìm hiểu thêm về dịch vụ và sản phẩm của chúng tôi thông qua các câu hỏi thường gặp.
        </p>
      </div>

      <div className="faq-content">
        <div className="faq-columns">
          {/* Left Column */}
          <div className="faq-column">
            {leftColumnFAQs.map((faq) => (
              <div key={faq.id} className="faq-item">
                <div className="faq-divider"></div>
                <div className="faq-question-container" onClick={() => toggleExpanded(faq.id)}>
                  <div className="faq-question-icon">?</div>
                  <div className="faq-question-text">
                    <span className="faq-question">{faq.question}</span>
                  </div>
                  <div className={`faq-chevron ${expandedItems.has(faq.id) ? 'expanded' : ''}`}>
                    ▼
                  </div>
                </div>
                {expandedItems.has(faq.id) && (
                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Right Column */}
          <div className="faq-column">
            {rightColumnFAQs.map((faq) => (
              <div key={faq.id} className="faq-item">
                <div className="faq-divider"></div>
                <div className="faq-question-container" onClick={() => toggleExpanded(faq.id)}>
                  <div className="faq-question-icon">?</div>
                  <div className="faq-question-text">
                    <span className="faq-question">{faq.question}</span>
                  </div>
                  <div className={`faq-chevron ${expandedItems.has(faq.id) ? 'expanded' : ''}`}>
                    ▼
                  </div>
                </div>
                {expandedItems.has(faq.id) && (
                  <div className="faq-answer">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default FAQ
