import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react'
import { Product } from '@/types'

interface CompareContextType {
  compareProducts: Product[]
  addToCompare: (product: Product) => boolean
  removeFromCompare: (productId: number) => void
  clearCompare: () => void
  isInCompare: (productId: number) => boolean
  canAddMore: boolean
  canCompareProduct: (product: Product) => boolean
}

const CompareContext = createContext<CompareContextType | undefined>(undefined)

export const useCompare = () => {
  const context = useContext(CompareContext)
  if (context === undefined) {
    throw new Error('useCompare must be used within a CompareProvider')
  }
  return context
}

interface CompareProviderProps {
  children: ReactNode
}

const MAX_COMPARE_ITEMS = 4

export const CompareProvider: React.FC<CompareProviderProps> = ({ children }) => {
  const [compareProducts, setCompareProducts] = useState<Product[]>([])

  const isInCompare = useCallback((productId: number): boolean => {
    return compareProducts.some(p => p.id === productId)
  }, [compareProducts])

  // Kiểm tra xem sản phẩm có cấu hình chi tiết để so sánh không
  const canCompareProduct = useCallback((product: Product): boolean => {
    // Chỉ cần có configurations là có thể so sánh, không cần check category
    return product.configurations != null && product.configurations.length > 0
  }, [])

  const addToCompare = useCallback((product: Product): boolean => {
    // Chỉ cho phép so sánh sản phẩm có cấu hình chi tiết
    if (!canCompareProduct(product)) {
      return false
    }

    if (compareProducts.length >= MAX_COMPARE_ITEMS) {
      return false
    }
    
    if (isInCompare(product.id)) {
      return false
    }

    setCompareProducts(prev => [...prev, product])
    return true
  }, [compareProducts, isInCompare, canCompareProduct])

  const removeFromCompare = useCallback((productId: number) => {
    setCompareProducts(prev => prev.filter(p => p.id !== productId))
  }, [])

  const clearCompare = useCallback(() => {
    setCompareProducts([])
  }, [])

  const canAddMore = compareProducts.length < MAX_COMPARE_ITEMS

  return (
    <CompareContext.Provider
      value={{
        compareProducts,
        addToCompare,
        removeFromCompare,
        clearCompare,
        isInCompare,
        canAddMore,
        canCompareProduct
      }}
    >
      {children}
    </CompareContext.Provider>
  )
}

