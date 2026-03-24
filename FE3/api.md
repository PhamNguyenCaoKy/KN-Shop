# KM Shop API Documentation

## Overview
This is a comprehensive e-commerce API built with ASP.NET Core 8.0, providing functionality for both users and administrators. The API follows RESTful principles and uses session-based authentication.

## Base URL
```
http://localhost:5000/api

```

## Authentication
The API uses **session-based authentication**. Users must login to get a session cookie that will be used for subsequent requests.

### Authentication Flow
1. **Login**: POST `/api/auth/login` with username/password
2. **Session Cookie**: Server sets `ASP.NET_SessionId` cookie
3. **Subsequent Requests**: Include the session cookie in all authenticated requests
4. **Logout**: Clear the session cookie (optional, session expires after 30 minutes)

### Important Notes for Frontend:
- Store session cookie automatically (browsers handle this)
- Include credentials in all requests: `credentials: 'include'` (fetch) or `withCredentials: true` (axios)
- Session expires after 30 minutes of inactivity
- No JWT tokens - only session-based authentication

## API Endpoints

### 1. Authentication APIs

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "string",
  "email": "string", 
  "password": "string",
  "fullName": "string",
  "phoneNumber": "string",
  "address": "string"
}
```

**Request Body:**
- `username` (required): 3-50 characters, alphanumeric
- `email` (required): valid email format
- `password` (required): minimum 6 characters
- `fullName` (required): 1-100 characters
- `phoneNumber` (optional): valid phone format
- `address` (optional): maximum 500 characters

**Response:**
```json
// Success (201 Created)
{
  "message": "User registered successfully",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "fullName": "Test User",
    "phoneNumber": "0123456789",
    "address": "123 Main St",
    "isActive": true,
    "isAdmin": false,
    "createdAt": "2024-01-01T00:00:00Z"
  }
}

// Error (400 Bad Request)
{
  "message": "Validation failed",
  "errors": {
    "username": ["Username is required"],
    "email": ["Email format is invalid"]
  }
}
```

**Frontend Integration Notes:**
- Validate form inputs before sending
- Show validation errors from response
- Redirect to login page after successful registration
- Handle duplicate username/email errors

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "string",
  "password": "string"
}
```

**Request Body:**
- `username` (required): registered username
- `password` (required): user password

**Response:**
```json
// Success (200 OK)
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "fullName": "Test User",
    "isActive": true,
    "isAdmin": false
  }
}

// Error (401 Unauthorized)
{
  "message": "Invalid username or password"
}

// Error (400 Bad Request)
{
  "message": "Account is deactivated"
}
```

**Frontend Integration Notes:**
- Store user info in context/state after successful login
- Redirect based on user role (admin/user)
- Show loading state during login
- Handle account deactivation gracefully
- Session cookie is automatically set by server

### 2. User Account Management APIs

#### Get User Profile
```http
GET /api/user/profile
```

**Response:**
```json
// Success (200 OK)
{
  "id": 1,
  "username": "testuser",
  "email": "test@example.com",
  "fullName": "Test User",
  "phoneNumber": "0123456789",
  "address": "123 Main St",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}

// Error (401 Unauthorized)
{
  "message": "Chưa đăng nhập"
}

// Error (404 Not Found)
{
  "message": "Không tìm thấy người dùng"
}
```

**Frontend Integration Notes:**
- Call this API on app initialization to check login status
- Use for profile page display
- Handle 401 by redirecting to login page

#### Update User Profile
```http
PUT /api/user/profile
Content-Type: application/json

{
  "fullName": "string",
  "phoneNumber": "string", 
  "address": "string"
}
```

**Request Body:**
- `fullName` (required): 1-100 characters
- `phoneNumber` (optional): valid phone format
- `address` (optional): maximum 500 characters

**Response:**
```json
// Success (200 OK)
{
  "id": 1,
  "username": "testuser",
  "email": "test@example.com",
  "fullName": "Updated Name",
  "phoneNumber": "0987654321",
  "address": "456 New St",
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T12:00:00Z"
}

// Error (400 Bad Request)
{
  "message": "Validation failed",
  "errors": {
    "fullName": ["Tên đầy đủ là bắt buộc"],
    "phoneNumber": ["Số điện thoại không hợp lệ"]
  }
}
```

**Frontend Integration Notes:**
- Pre-populate form with current user data
- Show validation errors inline
- Update user context after successful update
- Show success message

#### Change Password
```http
PUT /api/user/change-password
Content-Type: application/json

{
  "currentPassword": "string",
  "newPassword": "string",
  "confirmNewPassword": "string"
}
```

**Request Body:**
- `currentPassword` (required): current user password
- `newPassword` (required): minimum 6 characters
- `confirmNewPassword` (required): must match newPassword

**Response:**
```json
// Success (200 OK)
{
  "message": "Đổi mật khẩu thành công"
}

// Error (400 Bad Request)
{
  "message": "Mật khẩu hiện tại không đúng hoặc có lỗi xảy ra"
}

// Error (400 Bad Request)
{
  "message": "Validation failed",
  "errors": {
    "newPassword": ["Mật khẩu mới phải có ít nhất 6 ký tự"],
    "confirmNewPassword": ["Mật khẩu xác nhận không khớp"]
  }
}
```

**Frontend Integration Notes:**
- Validate password confirmation on frontend
- Show strength indicator for new password
- Clear form after successful change
- Consider logging out user after password change

#### Get Order History
```http
GET /api/user/orders?page=1&pageSize=10
```

**Query Parameters:**
- `page` (optional): page number, default 1
- `pageSize` (optional): items per page, default 10

**Response:**
```json
// Success (200 OK)
[
  {
    "id": 1,
    "orderNumber": "ORD20241018001",
    "subTotal": 20000000,
    "shippingFee": 30000,
    "totalAmount": 20030000,
    "status": 1,
    "paymentMethod": 0,
    "isPaid": true,
    "paidAt": "2024-10-18T10:00:00Z",
    "createdAt": "2024-10-18T09:30:00Z"
  }
]

// Error (401 Unauthorized)
{
  "message": "Chưa đăng nhập"
}
```

**Frontend Integration Notes:**
- Implement pagination UI
- Show order status with appropriate styling
- Display payment method and status
- Link to order detail page

#### Get Order by ID
```http
GET /api/user/orders/{orderId}
```

**Path Parameters:**
- `orderId` (required): order ID

**Response:**
```json
// Success (200 OK)
{
  "id": 1,
  "orderNumber": "ORD20241018001",
  "subTotal": 20000000,
  "shippingFee": 30000,
  "totalAmount": 20030000,
  "status": 1,
  "paymentMethod": 0,
  "isPaid": true,
  "paidAt": "2024-10-18T10:00:00Z",
  "createdAt": "2024-10-18T09:30:00Z",
  "customerName": "Test User",
  "customerPhone": "0123456789",
  "customerAddress": "123 Main St",
  "notes": "Please deliver in the morning",
  "items": [
    {
      "id": 1,
      "productId": 1,
      "productName": "iPhone 15",
      "productImage": "https://example.com/iphone15.jpg",
      "unitPrice": 20000000,
      "quantity": 1,
      "totalPrice": 20000000
    }
  ]
}

// Error (404 Not Found)
{
  "message": "Không tìm thấy đơn hàng"
}
```

**Frontend Integration Notes:**
- Use for order detail page
- Display all order information
- Show order items in a table/list
- Implement print functionality

### 3. Product APIs

#### Get Products
```http
GET /api/product?page=1&pageSize=10&search=&categoryId=&minPrice=&maxPrice=&sortBy=&sortOrder=
```

**Query Parameters:**
- `page` (optional): page number, default 1
- `pageSize` (optional): items per page, default 10
- `search` (optional): search term for product name/description
- `categoryId` (optional): filter by category ID
- `minPrice` (optional): minimum price filter
- `maxPrice` (optional): maximum price filter
- `sortBy` (optional): sort field (name, price, createdAt)
- `sortOrder` (optional): sort direction (asc, desc)

**Response:**
```json
// Success (200 OK)
{
  "products": [
    {
      "id": 1,
      "name": "iPhone 15",
      "description": "Latest iPhone model",
      "price": 25000000,
      "salePrice": 20000000,
      "sku": "IPH15-128",
      "stock": 50,
      "imageUrl": "https://example.com/iphone15.jpg",
      "isActive": true,
      "isFeatured": true,
      "categoryId": 1,
      "category": {
        "id": 1,
        "name": "Smartphones",
        "description": "Mobile phones",
        "isActive": true
      },
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "totalCount": 100,
  "pageSize": 10,
  "currentPage": 1,
  "totalPages": 10
}
```

**Frontend Integration Notes:**
- Implement search with debouncing
- Use filters for category and price range
- Implement sorting dropdown
- Show loading skeleton during fetch
- Handle empty results state

#### Get Product by ID
```http
GET /api/product/{id}
```

**Path Parameters:**
- `id` (required): product ID

**Response:**
```json
// Success (200 OK)
{
  "id": 1,
  "name": "iPhone 15",
  "description": "Latest iPhone model with advanced features",
  "price": 25000000,
  "salePrice": 20000000,
  "sku": "IPH15-128",
  "stock": 50,
  "imageUrl": "https://example.com/iphone15.jpg",
  "isActive": true,
  "isFeatured": true,
  "categoryId": 1,
  "category": {
    "id": 1,
    "name": "Smartphones",
    "description": "Mobile phones",
    "isActive": true
  },
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}

// Error (404 Not Found)
{
  "message": "Product not found"
}
```

**Frontend Integration Notes:**
- Use for product detail page
- Show product images in gallery
- Display stock availability
- Implement add to cart functionality
- Show related products

#### Get Categories
```http
GET /api/product/categories
```

**Response:**
```json
// Success (200 OK)
[
  {
    "id": 1,
    "name": "Smartphones",
    "description": "Mobile phones and accessories",
    "isActive": true
  },
  {
    "id": 2,
    "name": "Laptops",
    "description": "Laptop computers and accessories",
    "isActive": true
  }
]
```

**Frontend Integration Notes:**
- Use for category navigation menu
- Implement category filtering
- Show category hierarchy if needed
- Cache categories for better performance

#### Get Featured Products
```http
GET /api/product/featured?count=5
```

**Query Parameters:**
- `count` (optional): number of featured products, default 5

**Response:**
```json
// Success (200 OK)
[
  {
    "id": 1,
    "name": "iPhone 15",
    "description": "Latest iPhone model",
    "price": 25000000,
    "salePrice": 20000000,
    "sku": "IPH15-128",
    "stock": 50,
    "imageUrl": "https://example.com/iphone15.jpg",
    "isActive": true,
    "isFeatured": true,
    "categoryId": 1,
    "category": {
      "id": 1,
      "name": "Smartphones",
      "description": "Mobile phones",
      "isActive": true
    }
  }
]
```

**Frontend Integration Notes:**
- Use for homepage featured section
- Implement carousel/slider if needed
- Show sale price prominently
- Add quick add to cart buttons

### 4. Cart APIs

#### Get Cart
```http
GET /api/cart
```

**Response:**
```json
// Success (200 OK)
{
  "items": [
    {
      "id": 1,
      "productId": 1,
      "quantity": 2,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z",
      "product": {
        "id": 1,
        "name": "iPhone 15",
        "price": 25000000,
        "salePrice": 20000000,
        "imageUrl": "https://example.com/iphone15.jpg",
        "stock": 50,
        "category": {
          "id": 1,
          "name": "Smartphones"
        }
      }
    }
  ],
  "totalItems": 2,
  "subTotal": 40000000
}

// Error (401 Unauthorized)
{
  "message": "Chưa đăng nhập"
}
```

**Frontend Integration Notes:**
- Call this API on app initialization if user is logged in
- Use for cart page and cart icon badge
- Calculate total price on frontend
- Show loading state during fetch

#### Add Item to Cart
```http
POST /api/cart/add
Content-Type: application/json

{
  "productId": 1,
  "quantity": 2
}
```

**Request Body:**
- `productId` (required): product ID to add
- `quantity` (required): quantity to add (minimum 1)

**Response:**
```json
// Success (200 OK)
{
  "message": "Item added to cart successfully",
  "cartItem": {
    "id": 1,
    "productId": 1,
    "quantity": 2,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z",
    "product": {
      "id": 1,
      "name": "iPhone 15",
      "price": 25000000,
      "salePrice": 20000000,
      "imageUrl": "https://example.com/iphone15.jpg",
      "stock": 50,
      "category": {
        "id": 1,
        "name": "Smartphones"
      }
    }
  }
}

// Error (400 Bad Request)
{
  "message": "Product not found or out of stock"
}

// Error (400 Bad Request)
{
  "message": "Quantity exceeds available stock"
}
```

**Frontend Integration Notes:**
- Show success toast after adding
- Update cart count in header
- Disable add button if out of stock
- Validate quantity before sending
- Handle duplicate items (API will update quantity)

#### Update Cart Item
```http
PUT /api/cart/{cartItemId}
Content-Type: application/json

{
  "quantity": 3
}
```

**Path Parameters:**
- `cartItemId` (required): cart item ID

**Request Body:**
- `quantity` (required): new quantity (minimum 1)

**Response:**
```json
// Success (200 OK)
{
  "message": "Cart item updated successfully",
  "cartItem": {
    "id": 1,
    "productId": 1,
    "quantity": 3,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T12:00:00Z",
    "product": {
      "id": 1,
      "name": "iPhone 15",
      "price": 25000000,
      "salePrice": 20000000,
      "imageUrl": "https://example.com/iphone15.jpg",
      "stock": 50,
      "category": {
        "id": 1,
        "name": "Smartphones"
      }
    }
  }
}

// Error (404 Not Found)
{
  "message": "Cart item not found"
}

// Error (400 Bad Request)
{
  "message": "Quantity exceeds available stock"
}
```

**Frontend Integration Notes:**
- Use quantity input controls (+/- buttons)
- Update total price in real-time
- Show loading state during update
- Validate quantity limits

#### Remove from Cart
```http
DELETE /api/cart/{cartItemId}
```

**Path Parameters:**
- `cartItemId` (required): cart item ID

**Response:**
```json
// Success (200 OK)
{
  "message": "Item removed from cart successfully"
}

// Error (404 Not Found)
{
  "message": "Cart item not found"
}
```

**Frontend Integration Notes:**
- Show confirmation dialog before removing
- Update cart count immediately
- Remove item from UI after success
- Show undo option if needed

#### Clear Cart
```http
DELETE /api/cart
```

**Response:**
```json
// Success (200 OK)
{
  "message": "Cart cleared successfully"
}

// Error (401 Unauthorized)
{
  "message": "Chưa đăng nhập"
}
```

**Frontend Integration Notes:**
- Show confirmation dialog before clearing
- Reset cart UI to empty state
- Update cart count to 0
- Use after successful checkout

### 5. Order APIs

#### Create Order (Checkout)
```http
POST /api/order/checkout
Content-Type: application/json

{
  "customerName": "string",
  "customerPhone": "string",
  "customerAddress": "string", 
  "notes": "string",
  "paymentMethod": 0,
  "shippingFee": 0,
  "voucherCode": "string"
}
```

**Request Body:**
- `customerName` (required): customer full name
- `customerPhone` (required): customer phone number
- `customerAddress` (required): delivery address
- `notes` (optional): order notes
- `paymentMethod` (required): 0=COD, 1=VnPay
- `shippingFee` (optional): shipping cost, default 0
- `voucherCode` (optional): discount voucher code

**Response:**
```json
// Success (200 OK)
{
  "orderId": 1,
  "orderNumber": "ORD20241018001",
  "subTotal": 40000000,
  "shippingFee": 30000,
  "totalAmount": 40030000,
  "status": 0,
  "paymentMethod": 0,
  "isPaid": false,
  "paidAt": null,
  "createdAt": "2024-10-18T09:30:00Z",
  "vnPayUrl": null
}

// Error (400 Bad Request)
{
  "message": "Giỏ hàng trống. Không thể tạo đơn hàng."
}

// Error (400 Bad Request)
{
  "message": "Validation failed",
  "errors": {
    "customerName": ["Tên khách hàng là bắt buộc"],
    "customerPhone": ["Số điện thoại không hợp lệ"]
  }
}
```

**Frontend Integration Notes:**
- Validate form before submission
- Show order summary before confirming
- Handle different payment methods
- Redirect to payment URL for VnPay
- Clear cart after successful order

#### Create VnPay Payment URL
```http
POST /api/order/{orderId}/vnpay-url
Content-Type: application/json

{
  "amount": 40030000,
  "orderInfo": "Payment for order ORD20241018001"
}
```

**Path Parameters:**
- `orderId` (required): order ID

**Request Body:**
- `amount` (required): payment amount
- `orderInfo` (optional): order description

**Response:**
```json
// Success (200 OK)
{
  "paymentUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=4003000000&vnp_Command=pay&..."
}

// Error (404 Not Found)
{
  "message": "Order with ID 1 not found for user 1."
}

// Error (400 Bad Request)
{
  "message": "Order has already been paid."
}
```

**Frontend Integration Notes:**
- Redirect user to VnPay URL
- Handle payment success/failure
- Show loading state during URL generation
- Implement payment timeout handling

### 6. Payment APIs

#### VnPay Payment Callback
```http
GET /api/payment/vnpay-callback
```
*This endpoint is called by VnPay after payment completion*

**Query Parameters:**
- VnPay returns various parameters including transaction status

**Response:**
```json
// Success (200 OK)
{
  "message": "Payment successful, order status updated."
}

// Error (400 Bad Request)
{
  "message": "Payment failed: Invalid signature"
}
```

**Frontend Integration Notes:**
- This is handled by VnPay, not directly by frontend
- Configure return URL in VnPay settings
- Handle success/failure redirects

#### Test Payment Callback
```http
POST /api/payment/test-callback
Content-Type: application/json

{
  "success": true,
  "orderId": "1",
  "transactionId": "123456789",
  "paymentMethod": "VnPay",
  "vnPayResponseCode": "00"
}
```

**Request Body:**
- `success` (required): payment success status
- `orderId` (required): order ID
- `transactionId` (required): VnPay transaction ID
- `paymentMethod` (required): payment method name
- `vnPayResponseCode` (required): VnPay response code

**Response:**
```json
// Success (200 OK)
{
  "message": "Payment status updated successfully"
}

// Error (400 Bad Request)
{
  "message": "Invalid Order ID in test callback."
}
```

**Frontend Integration Notes:**
- Use for testing payment flow
- Simulate payment success/failure
- Test order status updates

### 7. FAQ APIs

#### Get Active FAQs (User)
```http
GET /api/faq
```

**Response:**
```json
// Success (200 OK)
[
  {
    "id": 1,
    "question": "Làm thế nào để đặt hàng?",
    "answer": "Bạn có thể đặt hàng bằng cách thêm sản phẩm vào giỏ hàng và tiến hành thanh toán.",
    "sortOrder": 1,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  },
  {
    "id": 2,
    "question": "Phương thức thanh toán nào được hỗ trợ?",
    "answer": "Chúng tôi hỗ trợ thanh toán COD và VnPay.",
    "sortOrder": 2,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
]

// Error (500 Internal Server Error)
{
  "message": "Đã xảy ra lỗi khi lấy danh sách FAQ."
}
```

**Frontend Integration Notes:**
- Use for FAQ page or help section
- Display questions in expandable format
- Sort by sortOrder field
- Show loading state during fetch
- Handle empty state gracefully

### 8. Admin APIs

#### Order Management

##### Get Orders
```http
GET /api/admin/orders?page=1&pageSize=10&status=&search=&startDate=&endDate=
```

##### Get Order by ID
```http
GET /api/admin/orders/{id}
```

##### Update Order Status
```http
PUT /api/admin/orders/{id}/status
Content-Type: application/json

{
  "status": 0 // 0=Pending, 1=Confirmed, 2=Shipped, 3=Delivered, 4=Cancelled
}
```

##### Get Order Statistics
```http
GET /api/admin/orders/statistics?startDate=&endDate=
```

#### User Management

##### Get Users
```http
GET /api/admin/users?page=1&pageSize=10&search=&isActive=&role=
```

##### Get User by ID
```http
GET /api/admin/users/{id}
```

##### Update User Status
```http
PUT /api/admin/users/{id}/status
Content-Type: application/json

{
  "isActive": true
}
```

##### Update User Role
```http
PUT /api/admin/users/{id}/role
Content-Type: application/json

{
  "isAdmin": true
}
```

##### Get User Statistics
```http
GET /api/admin/users/statistics
```

#### FAQ Management

##### Get FAQs
```http
GET /api/admin/faqs?page=1&pageSize=10&search=&isActive=
```

##### Get FAQ by ID
```http
GET /api/admin/faqs/{id}
```

##### Create FAQ
```http
POST /api/admin/faqs
Content-Type: application/json

{
  "question": "string",
  "answer": "string",
  "sortOrder": 0
}
```

##### Update FAQ
```http
PUT /api/admin/faqs/{id}
Content-Type: application/json

{
  "question": "string",
  "answer": "string",
  "sortOrder": 0,
  "isActive": true
}
```

##### Toggle FAQ Status
```http
PUT /api/admin/faqs/{id}/toggle-status
```

##### Delete FAQ
```http
DELETE /api/admin/faqs/{id}
```

#### Report Management

##### Get Dashboard Statistics
```http
GET /api/admin/reports/dashboard
```

##### Get Revenue Report
```http
GET /api/admin/reports/revenue?startDate=2024-01-01&endDate=2024-12-31&groupBy=day
```

##### Get Revenue Report (POST)
```http
POST /api/admin/reports/revenue
Content-Type: application/json

{
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-12-31T23:59:59Z",
  "groupBy": "day"
}
```

##### Get Sales Report
```http
GET /api/admin/reports/sales?startDate=2024-01-01&endDate=2024-12-31&groupBy=day
```

##### Get Sales Report (POST)
```http
POST /api/admin/reports/sales
Content-Type: application/json

{
  "startDate": "2024-01-01T00:00:00Z",
  "endDate": "2024-12-31T23:59:59Z",
  "groupBy": "day"
}
```

##### Get Top Selling Products
```http
GET /api/admin/reports/top-products?startDate=2024-01-01&endDate=2024-12-31&limit=10
```

#### Product Management

##### Get Products
```http
GET /api/admin/products?page=1&pageSize=10&search=&categoryId=&isActive=
```

##### Create Product
```http
POST /api/admin/products
Content-Type: application/json

{
  "name": "string",
  "description": "string",
  "price": 0,
  "salePrice": 0,
  "sku": "string",
  "stock": 0,
  "imageUrl": "string",
  "categoryId": 0
}
```

##### Update Product
```http
PUT /api/admin/products/{id}
Content-Type: application/json

{
  "name": "string",
  "description": "string", 
  "price": 0,
  "salePrice": 0,
  "sku": "string",
  "stock": 0,
  "imageUrl": "string",
  "isActive": true,
  "categoryId": 0
}
```

##### Delete Product
```http
DELETE /api/admin/products/{id}
```

#### Category Management

##### Get Categories
```http
GET /api/admin/categories?page=1&pageSize=10&search=&isActive=
```

##### Create Category
```http
POST /api/admin/categories
Content-Type: application/json

{
  "name": "string",
  "description": "string"
}
```

##### Update Category
```http
PUT /api/admin/categories/{id}
Content-Type: application/json

{
  "name": "string",
  "description": "string",
  "isActive": true
}
```

##### Delete Category
```http
DELETE /api/admin/categories/{id}
```

## Data Models

### User
```json
{
  "id": 0,
  "username": "string",
  "email": "string",
  "fullName": "string",
  "phoneNumber": "string",
  "address": "string",
  "isActive": true,
  "isAdmin": false,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### Product
```json
{
  "id": 0,
  "name": "string",
  "description": "string",
  "price": 0,
  "salePrice": 0,
  "sku": "string",
  "stock": 0,
  "imageUrl": "string",
  "isActive": true,
  "categoryId": 0,
  "category": {
    "id": 0,
    "name": "string",
    "description": "string",
    "isActive": true
  }
}
```

### Order
```json
{
  "id": 0,
  "orderNumber": "string",
  "userId": 0,
  "customerName": "string",
  "customerPhone": "string",
  "customerAddress": "string",
  "notes": "string",
  "subTotal": 0,
  "shippingFee": 0,
  "totalAmount": 0,
  "status": 0,
  "paymentMethod": 0,
  "isPaid": true,
  "paidAt": "2024-01-01T00:00:00Z",
  "createdAt": "2024-01-01T00:00:00Z",
  "orderItems": [
    {
      "id": 0,
      "orderId": 0,
      "productId": 0,
      "productName": "string",
      "productImage": "string",
      "unitPrice": 0,
      "quantity": 0,
      "totalPrice": 0,
      "product": {}
    }
  ]
}
```

### Cart
```json
{
  "id": 0,
  "userId": 0,
  "productId": 0,
  "quantity": 0,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z",
  "product": {}
}
```

### FAQ
```json
{
  "id": 0,
  "question": "string",
  "answer": "string",
  "sortOrder": 0,
  "isActive": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

### Revenue Report
```json
{
  "date": "2024-01-01T00:00:00Z",
  "totalRevenue": 0,
  "totalOrders": 0,
  "averageOrderValue": 0
}
```

### Sales Report
```json
{
  "date": "2024-01-01T00:00:00Z",
  "totalProductsSold": 0,
  "totalOrders": 0,
  "totalRevenue": 0,
  "topProducts": [
    {
      "productId": 0,
      "productName": "string",
      "quantitySold": 0,
      "revenue": 0,
      "percentage": 0
    }
  ]
}
```

### Dashboard Stats
```json
{
  "todayRevenue": 0,
  "yesterdayRevenue": 0,
  "thisMonthRevenue": 0,
  "lastMonthRevenue": 0,
  "todayOrders": 0,
  "yesterdayOrders": 0,
  "thisMonthOrders": 0,
  "lastMonthOrders": 0,
  "revenueGrowth": 0,
  "orderGrowth": 0,
  "topSellingProducts": [],
  "recentRevenue": []
}
```

## Enums

### OrderStatus
- 0: Pending
- 1: Confirmed  
- 2: Shipped
- 3: Delivered
- 4: Cancelled

### PaymentMethod
- 0: COD (Cash on Delivery)
- 1: Banking
- 2: VnPay

## Error Responses

All error responses follow this format:
```json
{
  "message": "Error description",
  "error": "Detailed error information (optional)"
}
```

## Common HTTP Status Codes

- 200: OK
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Internal Server Error

## VnPay Integration

The API includes VnPay payment integration with the following configuration:

- **Sandbox URL**: https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
- **Return URL**: /api/payment/vnpay-callback
- **Currency**: VND
- **Version**: 2.1.0

### VnPay Configuration
```json
{
  "Vnpay": {
    "TmnCode": "0I70VOD3",
    "HashSecret": "3VEBPVWWZCL4TL4OYO7KMQRNBRA9DLGU",
    "BaseUrl": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
    "Command": "pay",
    "CurrCode": "VND",
    "Version": "2.1.0",
    "Locale": "vn",
    "PaymentBackReturnUrl": "/api/payment/vnpay-callback"
  }
}
```

## Testing

Use the provided HTTP files for testing:
- `User_APIs_Complete.http` - Complete user API testing
- `Admin_APIs.http` - Admin API testing
- `Admin_Management_APIs.http` - Admin management API testing
- `FAQ_APIs.http` - FAQ management API testing
- `Report_APIs.http` - Report and analytics API testing
- `VnPay_Test_Guide.md` - VnPay integration testing guide

## Frontend Integration Workflows

### 1. User Authentication Flow
```
1. User visits app → Check if logged in (GET /api/user/profile)
2. If not logged in → Show login/register forms
3. User submits login → POST /api/auth/login
4. On success → Store user data in context/state
5. Redirect to appropriate page based on user role
6. For all subsequent requests → Include session cookie automatically
```

### 2. Shopping Cart Flow
```
1. User browses products → GET /api/product
2. User adds to cart → POST /api/cart/add
3. Update cart count in header
4. User views cart → GET /api/cart
5. User modifies quantities → PUT /api/cart/{id}
6. User removes items → DELETE /api/cart/{id}
7. User proceeds to checkout → POST /api/order/checkout
8. Clear cart after successful order
```

### 3. Order and Payment Flow
```
1. User fills checkout form → Validate on frontend
2. Submit order → POST /api/order/checkout
3. If COD → Show order confirmation
4. If VnPay → POST /api/order/{id}/vnpay-url
5. Redirect to VnPay URL
6. VnPay processes payment
7. VnPay redirects back to app
8. Show payment result
9. User can view order → GET /api/user/orders/{id}
```

### 4. Admin Dashboard Flow
```
1. Admin logs in → Check admin privileges
2. View dashboard → GET /api/admin/reports/dashboard
3. Manage orders → GET /api/admin/orders
4. Update order status → PUT /api/admin/orders/{id}/status
5. Manage users → GET /api/admin/users
6. View reports → GET /api/admin/reports/revenue
7. Manage FAQs → GET /api/admin/faqs
```

## Detailed Feature Workflows

### 1. Complete E-commerce Shopping Flow
```
1. User Registration/Login
   ├── POST /api/auth/register (new user)
   ├── POST /api/auth/login (existing user)
   └── Store user session

2. Product Browsing
   ├── GET /api/product (product list with filters)
   ├── GET /api/product/categories (category filter)
   ├── GET /api/product/featured (homepage featured)
   └── GET /api/product/{id} (product details)

3. Shopping Cart Management
   ├── POST /api/cart/add (add to cart)
   ├── GET /api/cart (view cart)
   ├── PUT /api/cart/{id} (update quantity)
   ├── DELETE /api/cart/{id} (remove item)
   └── DELETE /api/cart (clear cart)

4. Checkout Process
   ├── Validate cart (not empty)
   ├── POST /api/order/checkout (create order)
   ├── If COD → Show confirmation
   ├── If VnPay → POST /api/order/{id}/vnpay-url
   └── Redirect to payment gateway

5. Order Management
   ├── GET /api/user/orders (order history)
   ├── GET /api/user/orders/{id} (order details)
   └── Track order status updates

6. Account Management
   ├── GET /api/user/profile (view profile)
   ├── PUT /api/user/profile (update profile)
   ├── PUT /api/user/change-password (change password)
   └── Manage personal information
```

### 2. Admin Management Workflow
```
1. Admin Authentication
   ├── POST /api/auth/login (admin login)
   ├── Verify admin privileges
   └── Access admin dashboard

2. Dashboard Overview
   ├── GET /api/admin/reports/dashboard (statistics)
   ├── View revenue, orders, users metrics
   ├── GET /api/admin/reports/top-products (best sellers)
   └── Monitor system performance

3. Order Management
   ├── GET /api/admin/orders (all orders)
   ├── GET /api/admin/orders/{id} (order details)
   ├── PUT /api/admin/orders/{id}/status (update status)
   ├── GET /api/admin/orders/statistics (order analytics)
   └── Handle order issues

4. User Management
   ├── GET /api/admin/users (user list)
   ├── GET /api/admin/users/{id} (user details)
   ├── PUT /api/admin/users/{id}/status (activate/deactivate)
   ├── PUT /api/admin/users/{id}/role (change role)
   ├── GET /api/admin/users/statistics (user analytics)
   └── Manage user accounts

5. Product Management
   ├── GET /api/admin/products (product list)
   ├── POST /api/admin/products (create product)
   ├── PUT /api/admin/products/{id} (update product)
   ├── DELETE /api/admin/products/{id} (delete product)
   └── Manage inventory

6. Category Management
   ├── GET /api/admin/categories (category list)
   ├── POST /api/admin/categories (create category)
   ├── PUT /api/admin/categories/{id} (update category)
   ├── DELETE /api/admin/categories/{id} (delete category)
   └── Organize products

7. FAQ Management
   ├── GET /api/admin/faqs (FAQ list)
   ├── POST /api/admin/faqs (create FAQ)
   ├── PUT /api/admin/faqs/{id} (update FAQ)
   ├── PUT /api/admin/faqs/{id}/toggle-status (activate/deactivate)
   ├── DELETE /api/admin/faqs/{id} (delete FAQ)
   └── Manage help content

8. Reports and Analytics
   ├── GET /api/admin/reports/revenue (revenue reports)
   ├── GET /api/admin/reports/sales (sales reports)
   ├── GET /api/admin/reports/top-products (product analytics)
   ├── Filter by date ranges
   └── Export data for analysis
```

### 3. Payment Integration Flow
```
1. VnPay Integration Setup
   ├── Configure VnPay settings in appsettings.json
   ├── Set up sandbox environment
   ├── Configure return URLs
   └── Test payment flow

2. Payment Process
   ├── User selects VnPay payment
   ├── POST /api/order/checkout (create order)
   ├── POST /api/order/{id}/vnpay-url (generate payment URL)
   ├── Redirect to VnPay gateway
   ├── User completes payment on VnPay
   ├── VnPay redirects to callback URL
   ├── GET /api/payment/vnpay-callback (process result)
   ├── Update order status based on payment result
   └── Show success/failure message to user

3. Payment Testing
   ├── Use test card: 9704198526191432198
   ├── Test successful payments
   ├── Test failed payments
   ├── Test callback handling
   └── Verify order status updates
```

### 4. Error Handling and Recovery
```
1. Network Errors
   ├── Show "Connection failed" message
   ├── Provide retry button
   ├── Implement exponential backoff
   └── Fallback to cached data if available

2. Authentication Errors
   ├── 401 Unauthorized → Redirect to login
   ├── 403 Forbidden → Show access denied
   ├── Session expired → Clear user data
   └── Auto-refresh session if possible

3. Validation Errors
   ├── Display field-specific errors
   ├── Highlight invalid fields
   ├── Show error summary
   └── Prevent form submission

4. Server Errors
   ├── 500 Internal Server Error → Show generic message
   ├── Log error details for debugging
   ├── Provide contact information
   └── Implement error reporting

5. Data Errors
   ├── Empty results → Show empty state
   ├── Invalid data → Show error message
   ├── Missing data → Show loading state
   └── Corrupted data → Refresh page
```

## Important Frontend Considerations

### 1. Session Management
- **Always include credentials**: `credentials: 'include'` (fetch) or `withCredentials: true` (axios)
- **Handle session expiry**: Check for 401 responses and redirect to login
- **Store user state**: Use context/state management for user data
- **Auto-refresh**: Implement token refresh if needed (not applicable for session-based auth)

### 2. Error Handling
- **Network errors**: Show user-friendly messages
- **Validation errors**: Display field-specific errors
- **Server errors**: Show generic error messages
- **Loading states**: Show spinners/loading indicators
- **Empty states**: Handle no data scenarios gracefully

### 3. Data Validation
- **Frontend validation**: Validate forms before submission
- **Backend validation**: Always handle server-side validation errors
- **Real-time validation**: Validate as user types
- **File uploads**: Validate file types and sizes

### 4. Performance Optimization
- **Pagination**: Implement for all list endpoints
- **Caching**: Cache static data like categories
- **Debouncing**: Use for search inputs
- **Lazy loading**: Load data as needed
- **Image optimization**: Compress and resize images

### 5. Security Considerations
- **XSS Prevention**: Sanitize user inputs
- **CSRF Protection**: Include anti-CSRF tokens if implemented
- **Input validation**: Never trust client-side validation alone
- **Secure storage**: Don't store sensitive data in localStorage

### 6. User Experience
- **Responsive design**: Ensure mobile compatibility
- **Loading states**: Show progress indicators
- **Success feedback**: Confirm successful actions
- **Error recovery**: Provide ways to retry failed actions
- **Accessibility**: Follow WCAG guidelines

### 7. State Management
- **User state**: Store user info globally
- **Cart state**: Keep cart data synchronized
- **Order state**: Track order status
- **UI state**: Manage loading, error states

### 8. API Integration Patterns
```javascript
// Example API service pattern
class ApiService {
  constructor() {
    this.baseURL = 'http://localhost:5000/api';
  }

  async request(endpoint, options = {}) {
    const config = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication
  async login(credentials) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  }

  // Products
  async getProducts(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return this.request(`/product?${queryString}`);
  }

  // Cart
  async addToCart(productId, quantity) {
    return this.request('/cart/add', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity })
    });
  }

  // Orders
  async createOrder(orderData) {
    return this.request('/order/checkout', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
  }
}
```

## Frontend Development Checklist

### ✅ Pre-Development Setup
- [ ] Set up development environment
- [ ] Configure API base URL
- [ ] Set up state management (Redux/Zustand/Context)
- [ ] Configure routing (React Router/Vue Router)
- [ ] Set up HTTP client (Axios/Fetch)
- [ ] Configure environment variables
- [ ] Set up TypeScript (recommended)

### ✅ Authentication Implementation
- [ ] Implement login/register forms
- [ ] Handle session management
- [ ] Implement protected routes
- [ ] Add logout functionality
- [ ] Handle session expiry
- [ ] Implement role-based access control

### ✅ User Interface Components
- [ ] Product listing with filters
- [ ] Product detail page
- [ ] Shopping cart interface
- [ ] Checkout form
- [ ] Order history page
- [ ] User profile page
- [ ] Admin dashboard
- [ ] Responsive design for mobile

### ✅ API Integration
- [ ] Implement all API endpoints
- [ ] Handle loading states
- [ ] Implement error handling
- [ ] Add form validation
- [ ] Implement pagination
- [ ] Add search functionality
- [ ] Implement real-time updates

### ✅ Payment Integration
- [ ] Implement VnPay integration
- [ ] Handle payment success/failure
- [ ] Add payment status tracking
- [ ] Implement payment testing
- [ ] Handle payment callbacks

### ✅ Testing
- [ ] Unit tests for components
- [ ] Integration tests for API calls
- [ ] E2E tests for critical flows
- [ ] Test payment integration
- [ ] Test error scenarios
- [ ] Performance testing

### ✅ Performance Optimization
- [ ] Implement code splitting
- [ ] Add lazy loading
- [ ] Optimize images
- [ ] Implement caching
- [ ] Add service worker
- [ ] Minimize bundle size

### ✅ Security
- [ ] Sanitize user inputs
- [ ] Implement CSRF protection
- [ ] Secure API calls
- [ ] Validate all forms
- [ ] Handle sensitive data properly

## Best Practices for Frontend Development

### 1. Code Organization
```javascript
// Recommended folder structure
src/
├── components/          // Reusable UI components
│   ├── common/         // Common components (Button, Input, etc.)
│   ├── product/        // Product-related components
│   ├── cart/           // Cart-related components
│   └── admin/          // Admin-specific components
├── pages/              // Page components
├── services/           // API service functions
├── hooks/              // Custom React hooks
├── context/            // React context providers
├── utils/              // Utility functions
├── types/              // TypeScript type definitions
└── constants/          // Application constants
```

### 2. API Service Pattern
```javascript
// services/api.js
class ApiService {
  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  }

  async request(endpoint, options = {}) {
    const config = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, config);
      
      if (response.status === 401) {
        // Handle session expiry
        this.handleUnauthorized();
        throw new Error('Session expired');
      }
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Request failed');
      }
      
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  handleUnauthorized() {
    // Clear user data and redirect to login
    localStorage.removeItem('user');
    window.location.href = '/login';
  }
}

export default new ApiService();
```

### 3. Error Handling Pattern
```javascript
// hooks/useApi.js
import { useState, useCallback } from 'react';

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (apiCall) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall();
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { execute, loading, error };
};
```

### 4. Form Validation Pattern
```javascript
// utils/validation.js
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhone = (phone) => {
  const phoneRegex = /^[0-9]{10,11}$/;
  return phoneRegex.test(phone);
};

export const validateRequired = (value) => {
  return value && value.trim().length > 0;
};

// Usage in component
const [errors, setErrors] = useState({});

const validateForm = (data) => {
  const newErrors = {};
  
  if (!validateRequired(data.customerName)) {
    newErrors.customerName = 'Tên khách hàng là bắt buộc';
  }
  
  if (!validatePhone(data.customerPhone)) {
    newErrors.customerPhone = 'Số điện thoại không hợp lệ';
  }
  
  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};
```

### 5. State Management Pattern
```javascript
// context/AppContext.js
import { createContext, useContext, useReducer } from 'react';

const AppContext = createContext();

const initialState = {
  user: null,
  cart: [],
  loading: false,
  error: null
};

const appReducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'SET_CART':
      return { ...state, cart: action.payload };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
```

## Notes

1. **All timestamps are in UTC format**
2. **Session cookies are required for authenticated endpoints**
3. **Admin endpoints require admin privileges**
4. **Pagination is supported for list endpoints**
5. **All monetary values are in VND (Vietnamese Dong)**
6. **VnPay integration is configured for sandbox environment**
7. **Always handle loading and error states**
8. **Implement proper error boundaries**
9. **Use TypeScript for better type safety**
10. **Follow RESTful API conventions**
11. **Test all API endpoints thoroughly**
12. **Implement proper logging for debugging**
13. **Follow security best practices**
14. **Optimize for performance**
15. **Ensure mobile responsiveness**
