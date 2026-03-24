# Frontend Improvements & Flash Sale Feature - Implementation Notes

## Completed Work

### 1. Type Definitions ✅
Added comprehensive TypeScript types for Flash Sale feature in `src/types/index.ts`:
- `FlashSale` - Basic flash sale information
- `FlashSaleProduct` - Admin view of flash sale products
- `UserFlashSaleProduct` - User-facing flash sale product with timer
- `FlashSaleListResponse` - Paginated list response
- `FlashSaleDetailResponse` - Detailed flash sale with products

## Remaining Tasks

### 2. FlashSale Widget Component
**Location**: `src/components/FlashSaleWidget/`

**Features to implement:**
- Display countdown timer for flash sales
- Show active flash sale products
- Responsive card layout
- Add to cart functionality
- Quick view integration
- Modern design (reduced corner radius)

**API Endpoints to use:**
- `GET /api/flashsale/products/all` - Get all active flash sale products
- Cart and product APIs for interactions

### 3. Admin FlashSale Management Page
**Location**: `src/pages/Admin/AdminFlashSales.tsx`

**Features to implement:**
- List all flash sales with pagination
- Create new flash sale campaigns
- Edit flash sale details
- Toggle flash sale status
- Add/remove products to flash sales
- Set discount percentage
- Manage quantities
- Modern table UI
- Form validation

**API Endpoints to use:**
- `GET /api/admin/flashsale` - List flash sales
- `POST /api/admin/flashsale` - Create flash sale
- `PUT /api/admin/flashsale/{id}` - Update flash sale
- `DELETE /api/admin/flashsale/{id}` - Delete flash sale
- `PATCH /api/admin/flashsale/{id}/toggle-status` - Toggle status
- `POST /api/admin/flashsale/{flashSaleId}/products` - Add product
- `PUT /api/admin/flashsale/{flashSaleId}/products/{productId}` - Update product
- `DELETE /api/admin/flashsale/{flashSaleId}/products/{productId}` - Remove product

### 4. UI Modernization
**Tasks:**
- Reduce excessive rounded corners (currently 223 instances of border-radius)
- Standardize border-radius values:
  - Small elements (badges, tags): 4px
  - Buttons, inputs: 6px
  - Cards, modals: 8px
  - Large containers: 12px
- Update all CSS files consistently
- Maintain visual hierarchy

**Files to update:**
- All component CSS files (26 total)
- Global index.css
- Utility classes

### 5. Shared Component Refactoring
**Goals:**
- Create isolated styles for shared components
- Prevent cascading style changes
- Use CSS modules or scoped styles
- Improve component reusability

**Components to refactor:**
- ProductCard
- Button variants
- Modal components
- Form elements
- Navigation components

**Approach:**
1. Extract shared styles into utility classes
2. Use CSS variables for common values
3. Implement scoped styling
4. Create base component library

### 6. Integration with Existing Pages

**Pages to update:**

1. **Home Page** (`src/pages/Home/Home.tsx`)
   - Add Flash Sale section
   - Display FlashSale widget
   - Show prominent flash sale countdown
   - Link to flash sale products

2. **Products Page** (`src/pages/Products/Products.tsx`)
   - Filter for flash sale products
   - Highlight flash sale badges
   - Show flash sale pricing
   - Display time remaining

3. **Product Detail Page** (`src/pages/ProductDetail/ProductDetail.tsx`)
   - Check if product is in active flash sale
   - Display flash sale badge and countdown
   - Show original vs flash sale price
   - Handle flash sale quantity limits

4. **Cart Page** (`src/pages/Cart/Cart.tsx`)
   - Show flash sale indicators
   - Display time remaining for products
   - Handle expired flash sale scenarios

5. **Admin Dashboard** (`src/pages/Admin/AdminDashboard.tsx`)
   - Add flash sale statistics
   - Quick links to flash sale management
   - Active flash sale metrics

6. **Admin Navigation**
   - Add "Flash Sales" menu item
   - Create admin layout entry

## Design Guidelines

### Color Scheme
- Flash Sale Badge: Red gradient (#e74c3c to #c0392b)
- Timer Badge: Orange (#f39c12)
- Discount Badge: Red (#e74c3c)
- Progress Bar: Gradient (red to orange)

### Typography
- Countdown Timer: Bold, monospace font
- Flash Sale Title: Large, bold
- Product Name: Medium, regular

### Spacing
- Consistent padding: 16px standard, 24px large
- Card gaps: 12px
- Section spacing: 48px

### Borders & Radius
- Cards: 8px (reduced from 12px)
- Buttons: 6px
- Badges: 4px
- Modals: 12px
- Inputs: 6px

## Implementation Priorities

### Phase 1: Core Functionality
1. Create FlashSaleWidget component
2. Create AdminFlashSales management page
3. Add to admin navigation

### Phase 2: Integration
4. Integrate widget into Home page
5. Update ProductDetail to show flash sale info
6. Add flash sale indicators to Products page

### Phase 3: Polish
7. Modernize all CSS files
8. Refactor shared components
9. Add animations and transitions

## API Integration Notes

### Base URL
All API calls should use: `http://localhost:5000/api`

### Authentication
- Admin endpoints require session cookies
- User endpoints are public
- Include `credentials: 'include'` in fetch calls

### Error Handling
- Show toast notifications for errors
- Handle 404, 400, 500 status codes
- Display user-friendly Vietnamese messages

## State Management

### Flash Sale State
- Use React Context for flash sale data
- Cache active flash sales
- Auto-refresh countdown timers
- Handle expired flash sales gracefully

### Admin State
- Manage flash sale CRUD operations
- Handle product addition/removal
- Track form states and validation

## Testing Checklist

### Flash Sale Widget
- [ ] Displays active flash sales
- [ ] Countdown timer works correctly
- [ ] Add to cart functionality
- [ ] Responsive layout
- [ ] Loading states
- [ ] Error handling
- [ ] Empty states

### Admin Management
- [ ] Create flash sale
- [ ] Edit flash sale
- [ ] Delete flash sale
- [ ] Toggle status
- [ ] Add products
- [ ] Remove products
- [ ] Update quantities
- [ ] Form validation
- [ ] Error handling
- [ ] Success notifications

### Integration
- [ ] Home page integration
- [ ] Products page integration
- [ ] Product detail integration
- [ ] Cart integration
- [ ] Admin dashboard integration

## Performance Considerations

1. **Countdown Timer**
   - Use setInterval for timers
   - Clean up on unmount
   - Avoid unnecessary re-renders
   - Use React.memo where appropriate

2. **Data Fetching**
   - Cache flash sale data
   - Use pagination for large lists
   - Debounce search inputs
   - Implement loading states

3. **Rendering**
   - Virtualize long lists
   - Lazy load images
   - Use CSS transforms for animations
   - Minimize layout shifts

## Accessibility

- Add ARIA labels to countdown timers
- Ensure keyboard navigation
- Provide alternative text for badges
- Maintain color contrast ratios
- Test with screen readers

## Browser Support

- Modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile responsive
- Graceful degradation for older browsers

## Deployment Notes

- Build production bundle
- Test on staging environment
- Verify API endpoints are accessible
- Check CORS configuration
- Validate authentication flows


