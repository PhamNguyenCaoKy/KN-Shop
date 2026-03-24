import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { useAuth } from './AuthContext'

interface CartItem {
  id: number
  productId: number
  quantity: number
  selectedAttributes?: string | null // JSON string of selected attributes
  createdAt: string
  updatedAt: string
  product: {
    id: number
    name: string
    price: number
    salePrice?: number
    imageUrl: string
    stock: number
    category: {
      id: number
      name: string
    }
  }
}

interface CartContextType {
  cartItems: CartItem[]
  totalItems: number
  subTotal: number
  isLoading: boolean
  addToCart: (productId: number, quantity: number, attributes?: ProductAttribute[]) => Promise<boolean>
  updateCartItem: (cartItemId: number, quantity: number) => Promise<boolean>
  removeFromCart: (cartItemId: number) => Promise<boolean>
  clearCart: () => Promise<boolean>
  fetchCart: () => Promise<void>
}

interface ProductAttribute {
  name: string
  value: string
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export const useCart = () => {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}

interface CartProviderProps {
  children: ReactNode
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const { isLoggedIn } = useAuth()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0)
  const subTotal = cartItems.reduce((sum, item) => {
    const price = item.product.salePrice ?? item.product.price
    return sum + (price * item.quantity)
  }, 0)

  const fetchCart = useCallback(async () => {
    if (!isLoggedIn) {
      setCartItems([])
      return
    }

    try {
      setIsLoading(true)
      const response = await fetch('http://localhost:5000/api/cart', {
        credentials: 'include'
      })

      if (response.ok) {
        const data = await response.json()
        setCartItems(data.items || [])
      } else {
        setCartItems([])
      }
    } catch (error) {
      console.error('Error fetching cart:', error)
      setCartItems([])
    } finally {
      setIsLoading(false)
    }
  }, [isLoggedIn])

  const addToCart = async (productId: number, quantity: number, attributes?: ProductAttribute[]): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      setIsLoading(true)
      const response = await fetch('http://localhost:5000/api/cart/add', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ 
          productId, 
          quantity,
          selectedAttributes: attributes && attributes.length > 0 ? JSON.stringify(attributes) : null
        })
      })

      if (response.ok) {
        await fetchCart() // Refresh cart
        return true
      } else {
        const errorData = await response.json()
        console.error('Error adding to cart:', errorData.message)
        return false
      }
    } catch (error) {
      console.error('Error adding to cart:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const updateCartItem = async (cartItemId: number, quantity: number): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      setIsLoading(true)
      const response = await fetch(`http://localhost:5000/api/cart/${cartItemId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ quantity })
      })

      if (response.ok) {
        await fetchCart() // Refresh cart
        return true
      } else {
        const errorData = await response.json()
        console.error('Error updating cart item:', errorData.message)
        return false
      }
    } catch (error) {
      console.error('Error updating cart item:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const removeFromCart = async (cartItemId: number): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      setIsLoading(true)
      const response = await fetch(`http://localhost:5000/api/cart/${cartItemId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (response.ok) {
        await fetchCart() // Refresh cart
        return true
      } else {
        const errorData = await response.json()
        console.error('Error removing from cart:', errorData.message)
        return false
      }
    } catch (error) {
      console.error('Error removing from cart:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  const clearCart = async (): Promise<boolean> => {
    if (!isLoggedIn) {
      return false
    }

    try {
      setIsLoading(true)
      const response = await fetch('http://localhost:5000/api/cart', {
        method: 'DELETE',
        credentials: 'include'
      })

      if (response.ok) {
        await fetchCart() // Refresh cart
        return true
      } else {
        const errorData = await response.json()
        console.error('Error clearing cart:', errorData.message)
        return false
      }
    } catch (error) {
      console.error('Error clearing cart:', error)
      return false
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch cart when user logs in
  useEffect(() => {
    if (isLoggedIn) {
      fetchCart()
    } else {
      setCartItems([])
    }
  }, [isLoggedIn, fetchCart])

  const value = {
    cartItems,
    totalItems,
    subTotal,
    isLoading,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    fetchCart
  }

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}
