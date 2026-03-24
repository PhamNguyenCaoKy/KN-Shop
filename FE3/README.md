# KM Shop Frontend

Ứng dụng frontend cho KM Shop được xây dựng bằng React và TypeScript.

## Công nghệ sử dụng

- **React 18** - Thư viện UI
- **TypeScript** - Ngôn ngữ lập trình
- **Vite** - Build tool và dev server
- **React Router** - Routing
- **CSS3** - Styling

## Cấu trúc dự án

```
src/
├── components/          # Các component tái sử dụng
│   ├── Layout/         # Layout components
│   ├── Header/         # Header component
│   ├── Footer/         # Footer component
│   ├── FlashSaleWidget/ # Flash Sale widget
│   ├── CartModal/       # Shopping cart modal
│   └── QuickViewModal/  # Quick view modal
├── pages/              # Các trang chính
│   ├── Home/          # Trang chủ
│   ├── About/         # Trang giới thiệu
│   ├── Products/      # Trang sản phẩm
│   ├── Contact/       # Trang liên hệ
│   ├── Admin/         # Admin pages
│   │   ├── AdminDashboard/
│   │   ├── AdminFlashSales/
│   │   ├── AdminProducts/
│   │   └── AdminOrders/
│   └── Profile/       # User profile
├── context/           # React context providers
│   ├── AuthContext.tsx
│   ├── CartContext.tsx
│   └── ToastContext.tsx
├── hooks/             # Custom hooks
├── utils/             # Utility functions
├── types/             # TypeScript type definitions
├── App.tsx           # Main App component
├── main.tsx          # Entry point
└── index.css         # Global styles
```

## Cài đặt và chạy

1. Cài đặt dependencies:
```bash
npm install
```

2. Chạy development server:
```bash
npm run dev
```

3. Build cho production:
```bash
npm run build
```

4. Preview build:
```bash
npm run preview
```

## Scripts có sẵn

- `npm run dev` - Chạy development server
- `npm run build` - Build ứng dụng cho production
- `npm run preview` - Preview build
- `npm run lint` - Chạy ESLint
- `npm run type-check` - Kiểm tra TypeScript types

## Tính năng

- ✅ Responsive design
- ✅ TypeScript support
- ✅ React Router cho navigation
- ✅ Custom hooks
- ✅ Utility functions
- ✅ CSS Grid và Flexbox
- ✅ Modern CSS features
- ✅ Flash Sale Widget
- ✅ Admin Flash Sale Management
- ✅ Product browsing & filtering
- ✅ Shopping cart
- ✅ Order management
- ✅ User authentication

## Cấu hình

- **Port**: 3000 (có thể thay đổi trong vite.config.ts)
- **Path aliases**: Đã cấu hình @/ cho src/
- **TypeScript**: Strict mode enabled
- **ESLint**: Cấu hình cho React và TypeScript
