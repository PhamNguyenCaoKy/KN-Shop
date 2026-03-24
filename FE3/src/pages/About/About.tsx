import React from 'react'
import './About.css'

const About: React.FC = () => {
  return (
    <div className="about">
      <div className="container">
        <div className="about-content">
          <h1>Về chúng tôi</h1>
          <div className="about-text">
            <p>
              KM Shop được thành lập với mục tiêu mang đến cho khách hàng những sản phẩm 
              chất lượng cao với giá cả hợp lý. Chúng tôi cam kết cung cấp dịch vụ tốt nhất 
              và đảm bảo sự hài lòng của khách hàng.
            </p>
            <p>
              Với đội ngũ nhân viên giàu kinh nghiệm và tận tâm, chúng tôi luôn nỗ lực 
              để phát triển và mở rộng danh mục sản phẩm, đáp ứng nhu cầu đa dạng của 
              khách hàng.
            </p>
          </div>
          
          <div className="about-stats">
            <div className="stat-item">
              <h3>1000+</h3>
              <p>Khách hàng hài lòng</p>
            </div>
            <div className="stat-item">
              <h3>500+</h3>
              <p>Sản phẩm đa dạng</p>
            </div>
            <div className="stat-item">
              <h3>5+</h3>
              <p>Năm kinh nghiệm</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default About
