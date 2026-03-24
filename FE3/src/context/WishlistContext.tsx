import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { useAuth } from './AuthContext'

interface WishlistItem {
  id: number
  productId: number
  productName: string
  productImageUrl?: string
  productPrice: number
  productSalePrice?: number
  productStock: number
  productIsActive: boolean
  productSKU?: string
  categoryName?: string
  createdAt: string
}

interface WishlistContextType {
  wishlistItems: WishlistItem[]
  isLoading: boolean
  isInWishlist: (productId: number) => boolean
  addToWishlist: (productId: number) => Promise<boolean>
  removeFromWishlist: (productId: number) => Promise<boolean>
  removeFromWishlistById: (wishlistItemId: number) => Promise<boolean>
  fetchWishlist: () => Promise<void>
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined)

export const useWishlist = () => {
  const context = useContext(WishlistContext)
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return context
}

interface WishlistProviderProps {
  children: ReactNode
}

export const WishlistProvider: React.FC<WishlistProviderProps> = ({ children }) => {
  const { isLoggedIn } = useAuth()
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const isInWishlist = useCallback((productId: number): boolean => {
    return wishlistItems.some(item => item.productId === productId)
  }, [wishlistItems])

  const fetchWishlist = useCallback(async () => {
    if (!isLoggedIn) {
      setWishlistItems([])
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch('http://localhost:5000/api/wishlist', {
        credentials: 'include'
      })

      if (response.ok) {
        const data = await response.json()
        setWishlistItems(data || [])
      } else {
        setWishlistItems([])
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error)
      setWishlistItems([])
    } finally {
      setIsLoading(false)
    }
  }, [isLoggedIn])

  const addToWishlist = useCallback(async (productId: number): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      const response = await fetch('http://localhost:5000/api/wishlist/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ productId })
      })

      if (response.ok) {
        await fetchWishlist()
        return true
      }
      return false
    } catch (error) {
      console.error('Error adding to wishlist:', error)
      return false
    }
  }, [isLoggedIn, fetchWishlist])

  const removeFromWishlist = useCallback(async (productId: number): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      const response = await fetch(`http://localhost:5000/api/wishlist/product/${productId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (response.ok) {
        await fetchWishlist()
        return true
      }
      return false
    } catch (error) {
      console.error('Error removing from wishlist:', error)
      return false
    }
  }, [isLoggedIn, fetchWishlist])

  const removeFromWishlistById = useCallback(async (wishlistItemId: number): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      const response = await fetch(`http://localhost:5000/api/wishlist/${wishlistItemId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (response.ok) {
        await fetchWishlist()
        return true
      }
      return false
    } catch (error) {
      console.error('Error removing from wishlist:', error)
      return false
    }
  }, [isLoggedIn, fetchWishlist])

  useEffect(() => {
    fetchWishlist()
  }, [fetchWishlist])

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        isLoading,
        isInWishlist,
        addToWishlist,
        removeFromWishlist,
        removeFromWishlistById,
        fetchWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

