// Common types used throughout the application

export interface ProductAttribute {
  id?: number
  name: string
  value: string
}

export interface ProductConfiguration {
  id?: number
  name: string
  value: string
}

export interface Product {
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
  categoryName: string
  weight: number
  brand: string
  createdAt: string
  updatedAt: string
  attributes?: ProductAttribute[]
  configurations?: ProductConfiguration[]
}

export interface ProductsResponse {
  products: Product[]
  totalCount: number
  pageSize: number
  currentPage: number
  totalPages: number
}

export interface Category {
  id: number
  name: string
  description: string
  imageUrl: string
  parentId: number | null
  parentName: string | null
  isElectronics: boolean
  sortOrder: number
  children: Category[]
}

export interface User {
  id: number
  username: string
  email: string
  fullName: string
  phoneNumber?: string
  address?: string
  isActive: boolean
  isAdmin: boolean
  createdAt?: string
  updatedAt?: string
}

export interface LoginResponse {
  message: string
  user: User
}

export interface ContactForm {
  name: string
  email: string
  phone?: string
  message: string
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

export interface PaginationParams {
  page: number
  limit: number
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// Order Status Enum
export enum OrderStatus {
  Pending = 0,
  Confirmed = 1,
  Processing = 2,
  Shipped = 3,
  Delivered = 4,
  Cancelled = 5
}

// Order interfaces
export interface OrderItem {
  productId: number
  quantity: number
  selectedAttributes?: string // JSON string of selected attributes
}

export interface BuyNowRequest {
  customerName: string
  customerPhone: string
  customerAddress: string
  notes: string
  shippingFee: number
  paymentMethod: number
  items: OrderItem[]
}

// Flash Sale interfaces
export interface FlashSale {
  id: number
  name: string
  description?: string
  startTime: string
  endTime: string
  isActive: boolean
  isOngoing: boolean
  totalProducts: number
  createdAt: string
  updatedAt?: string
}

export interface FlashSaleProduct {
  id: number
  flashSaleId: number
  productId: number
  productName: string
  productImage?: string
  originalPrice: number
  salePrice: number
  discountPercentage: number
  quantity: number
  soldQuantity: number
  remainingQuantity: number
  createdAt: string
  updatedAt?: string
}

export interface UserFlashSaleProduct {
  id: number
  flashSaleId: number
  flashSaleName: string
  productId: number
  productName: string
  productDescription?: string
  productImage?: string
  originalPrice: number
  salePrice: number
  discountPercentage: number
  availableQuantity: number
  flashSaleEndTime: string
  isEnded: boolean
  timeRemaining?: string
}

export interface FlashSaleListResponse {
  flashSales: FlashSale[]
  totalCount: number
  page: number
  pageSize: number
  totalPages: number
}

export interface FlashSaleDetailResponse extends FlashSale {
  products: FlashSaleProduct[]
}

// Banner interfaces
export interface PopupNotification {
  id: number
  imageUrl: string
  linkUrl?: string
  isActive: boolean
  createdAt: string
  updatedAt?: string
}

export interface Banner {
  id: number
  title: string
  description?: string
  imageUrl?: string
  bannerType: string // "Home" or "Category"
  categoryId?: number
  categoryName?: string
  linkUrl?: string
  backgroundColor?: string
  textColor?: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt?: string
}
