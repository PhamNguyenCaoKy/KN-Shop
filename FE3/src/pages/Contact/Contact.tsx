import React from 'react'
import './Contact.css'

const Contact: React.FC = () => {
  return (
    <div className="contact">
      <div className="container">
        <h1 className="text-center mb-4">Liên hệ với chúng tôi</h1>
        <div className="contact-content">
          <div className="contact-info">
            <h2>Thông tin liên hệ</h2>
            <div className="info-item">
              <h3>Địa chỉ</h3>
              <p>123 Đường ABC, Quận XYZ, TP.HCM</p>
            </div>
            <div className="info-item">
              <h3>Điện thoại</h3>
              <p>0123 456 789</p>
            </div>
            <div className="info-item">
              <h3>Email</h3>
              <p>info@kmshop.com</p>
            </div>
            <div className="info-item">
              <h3>Giờ làm việc</h3>
              <p>Thứ 2 - Thứ 6: 8:00 - 18:00</p>
              <p>Thứ 7: 8:00 - 12:00</p>
            </div>
          </div>
          
          <div className="contact-form">
            <h2>Gửi tin nhắn</h2>
            <form>
              <div className="form-group">
                <label htmlFor="name">Họ và tên</label>
                <input type="text" id="name" name="name" required />
              </div>
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input type="email" id="email" name="email" required />
              </div>
              <div className="form-group">
                <label htmlFor="phone">Số điện thoại</label>
                <input type="tel" id="phone" name="phone" />
              </div>
              <div className="form-group">
                <label htmlFor="message">Tin nhắn</label>
                <textarea id="message" name="message" rows={5} required></textarea>
              </div>
              <button type="submit" className="btn btn-primary">Gửi tin nhắn</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Contact
