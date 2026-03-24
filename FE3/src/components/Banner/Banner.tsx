import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Banner as BannerType } from '@/types'
import './Banner.css'

interface BannerProps {
  bannerType: 'Home' | 'Category'
  categoryId?: number
}

const Banner: React.FC<BannerProps> = ({ bannerType, categoryId }) => {
  const [banners, setBanners] = useState<BannerType[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchBanners()
  }, [bannerType, categoryId])

  // Auto-play carousel: change banner every 3 seconds
  useEffect(() => {
    if (banners.length > 1) {
      const interval = setInterval(() => {
        setCurrentIndex((prevIndex) => 
          prevIndex === banners.length - 1 ? 0 : prevIndex + 1
        )
      }, 3000) // 3 seconds

      return () => clearInterval(interval)
    }
  }, [banners.length])

  const fetchBanners = async () => {
    try {
      setLoading(true)
      const params = new URLSearchParams({
        bannerType: bannerType
      })
      if (categoryId) {
        params.append('categoryId', categoryId.toString())
      }

      const response = await fetch(`http://localhost:5000/api/banner?${params}`)
      if (response.ok) {
        const data = await response.json()
        if (Array.isArray(data) && data.length > 0) {
          setBanners(data)
          setCurrentIndex(0)
        } else {
          setBanners([])
        }
      } else {
        setBanners([])
      }
    } catch (error) {
      console.error('Error fetching banners:', error)
      setBanners([])
    } finally {
      setLoading(false)
    }
  }

  const goToPrevious = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? banners.length - 1 : prevIndex - 1
    )
  }

  const goToNext = () => {
    setCurrentIndex((prevIndex) => 
      prevIndex === banners.length - 1 ? 0 : prevIndex + 1
    )
  }

  if (loading) {
    return null
  }

  if (banners.length === 0) {
    return null
  }

  const currentBanner = banners[currentIndex]
  const showCarousel = banners.length > 1

  const BannerContent = ({ banner }: { banner: BannerType }) => (
    <div className="banner-content">
      <img src={banner.imageUrl} alt="Banner" />
    </div>
  )

  const renderBanner = (banner: BannerType) => {
    if (banner.linkUrl) {
      return (
        <Link to={banner.linkUrl} className="banner-link">
          <BannerContent banner={banner} />
        </Link>
      )
    }
    return <BannerContent banner={banner} />
  }

  // Check if we're on products page (category banner)
  const isProductsPage = bannerType === 'Category' && categoryId !== undefined

  if (showCarousel) {
    return (
      <section className={`banner-section banner-carousel ${isProductsPage ? 'banner-content-width' : ''}`}>
        {isProductsPage ? (
          <div className="banner-container">
            <div className="banner-carousel-container">
              {renderBanner(currentBanner)}
              <button 
                className="banner-nav-button banner-nav-prev" 
                onClick={goToPrevious}
                aria-label="Previous banner"
              >
                ‹
              </button>
              <button 
                className="banner-nav-button banner-nav-next" 
                onClick={goToNext}
                aria-label="Next banner"
              >
                ›
              </button>
              <div className="banner-indicators">
                {banners.map((_, index) => (
                  <button
                    key={index}
                    className={`banner-indicator ${index === currentIndex ? 'active' : ''}`}
                    onClick={() => setCurrentIndex(index)}
                    aria-label={`Go to banner ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="banner-container-home">
            <div className="banner-carousel-container">
              {renderBanner(currentBanner)}
              <button 
                className="banner-nav-button banner-nav-prev" 
                onClick={goToPrevious}
                aria-label="Previous banner"
              >
                ‹
              </button>
              <button 
                className="banner-nav-button banner-nav-next" 
                onClick={goToNext}
                aria-label="Next banner"
              >
                ›
              </button>
              <div className="banner-indicators">
                {banners.map((_, index) => (
                  <button
                    key={index}
                    className={`banner-indicator ${index === currentIndex ? 'active' : ''}`}
                    onClick={() => setCurrentIndex(index)}
                    aria-label={`Go to banner ${index + 1}`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    )
  }

  // Single banner - no carousel
  return (
    <section className={`banner-section ${isProductsPage ? 'banner-content-width' : ''}`}>
      {isProductsPage ? (
        <div className="banner-container">
          {renderBanner(currentBanner)}
        </div>
      ) : (
        <div className="banner-container-home">
          {renderBanner(currentBanner)}
        </div>
      )}
    </section>
  )
}

export default Banner

