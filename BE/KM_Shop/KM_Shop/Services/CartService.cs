using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class CartService : ICartService
    {
        private readonly ApplicationDbContext _context;

        public CartService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<CartSummaryDto> GetUserCartAsync(int userId)
        {
            var cartItems = await _context.Carts
                .Where(c => c.UserId == userId)
                .Include(c => c.Product)
                .ThenInclude(p => p.Category)
                .Where(c => c.Product != null && !c.Product.IsDeleted && c.Product.IsActive) // Chỉ lấy products chưa bị xóa và đang active
                .ToListAsync();
            
            // Xóa các cart items có product đã bị xóa hoặc inactive
            var itemsToRemove = await _context.Carts
                .Where(c => c.UserId == userId)
                .Include(c => c.Product)
                .Where(c => c.Product == null || c.Product.IsDeleted || !c.Product.IsActive)
                .ToListAsync();
            
            if (itemsToRemove.Any())
            {
                _context.Carts.RemoveRange(itemsToRemove);
                await _context.SaveChangesAsync();
            }

            var cartDtos = cartItems.Select(c => new CartDto
            {
                Id = c.Id,
                UserId = c.UserId,
                ProductId = c.ProductId,
                Quantity = c.Quantity,
                SelectedAttributes = c.SelectedAttributes,
                CreatedAt = c.CreatedAt,
                UpdatedAt = c.UpdatedAt,
                Product = new ProductDto
                {
                    Id = c.Product.Id,
                    Name = c.Product.Name,
                    Description = c.Product.Description,
                    Price = c.Product.Price,
                    SalePrice = c.Product.SalePrice,
                    SKU = c.Product.SKU,
                    Stock = c.Product.Stock,
                    ImageUrl = c.Product.ImageUrl,
                    IsActive = c.Product.IsActive,
                    CategoryId = c.Product.CategoryId,
                    Category = c.Product.Category != null ? new CategoryDto
                    {
                        Id = c.Product.Category.Id,
                        Name = c.Product.Category.Name,
                        Description = c.Product.Category.Description,
                        IsActive = c.Product.Category.IsActive
                    } : null
                }
            }).ToList();

            var totalItems = cartDtos.Sum(c => c.Quantity);
            var totalAmount = cartDtos.Sum(c => c.Quantity * (c.Product?.SalePrice ?? c.Product?.Price ?? 0));

            return new CartSummaryDto
            {
                Items = cartDtos,
                TotalItems = totalItems,
                TotalAmount = totalAmount
            };
        }

        public async Task<CartDto> AddToCartAsync(int userId, AddToCartRequest request)
        {
            // Check if product exists, is active and not deleted
            var product = await _context.Products
                .FirstOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive && !p.IsDeleted);

            if (product == null)
            {
                throw new ArgumentException("Product not found, inactive or deleted");
            }

            // Check if product with same attributes is already in cart
            var existingCartItem = await _context.Carts
                .FirstOrDefaultAsync(c => c.UserId == userId 
                    && c.ProductId == request.ProductId
                    && c.SelectedAttributes == request.SelectedAttributes);

            if (existingCartItem != null)
            {
                // Check stock availability for updated quantity
                var newQuantity = existingCartItem.Quantity + request.Quantity;
                if (newQuantity > product.Stock)
                {
                    throw new ArgumentException($"Không đủ hàng trong kho. Số lượng có sẵn: {product.Stock}");
                }

                // Update quantity and attributes if changed
                existingCartItem.Quantity = newQuantity;
                if (request.SelectedAttributes != existingCartItem.SelectedAttributes)
                {
                    existingCartItem.SelectedAttributes = request.SelectedAttributes;
                }
                existingCartItem.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                // Reload with product data
                existingCartItem = await _context.Carts
                    .Include(c => c.Product)
                    .ThenInclude(p => p.Category)
                    .FirstOrDefaultAsync(c => c.Id == existingCartItem.Id);
            }
            else
            {
                // Check stock availability for new item
                if (request.Quantity > product.Stock)
                {
                    throw new ArgumentException($"Không đủ hàng trong kho. Số lượng có sẵn: {product.Stock}");
                }

                // Add new item to cart
                var cartItem = new Cart
                {
                    UserId = userId,
                    ProductId = request.ProductId,
                    Quantity = request.Quantity,
                    SelectedAttributes = request.SelectedAttributes,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Carts.Add(cartItem);
                await _context.SaveChangesAsync();

                // Reload with product data
                existingCartItem = await _context.Carts
                    .Include(c => c.Product)
                    .ThenInclude(p => p.Category)
                    .FirstOrDefaultAsync(c => c.Id == cartItem.Id);
            }

            if (existingCartItem == null)
            {
                throw new InvalidOperationException("Failed to create or update cart item");
            }

            return new CartDto
            {
                Id = existingCartItem.Id,
                UserId = existingCartItem.UserId,
                ProductId = existingCartItem.ProductId,
                Quantity = existingCartItem.Quantity,
                SelectedAttributes = existingCartItem.SelectedAttributes,
                CreatedAt = existingCartItem.CreatedAt,
                UpdatedAt = existingCartItem.UpdatedAt,
                Product = new ProductDto
                {
                    Id = existingCartItem.Product.Id,
                    Name = existingCartItem.Product.Name,
                    Description = existingCartItem.Product.Description,
                    Price = existingCartItem.Product.Price,
                    SalePrice = existingCartItem.Product.SalePrice,
                    SKU = existingCartItem.Product.SKU,
                    Stock = existingCartItem.Product.Stock,
                    ImageUrl = existingCartItem.Product.ImageUrl,
                    IsActive = existingCartItem.Product.IsActive,
                    CategoryId = existingCartItem.Product.CategoryId,
                    Category = existingCartItem.Product.Category != null ? new CategoryDto
                    {
                        Id = existingCartItem.Product.Category.Id,
                        Name = existingCartItem.Product.Category.Name,
                        Description = existingCartItem.Product.Category.Description,
                        IsActive = existingCartItem.Product.Category.IsActive
                    } : null
                }
            };
        }

        public async Task<CartDto> UpdateCartItemAsync(int userId, int cartItemId, UpdateCartRequest request)
        {
            var cartItem = await _context.Carts
                .Include(c => c.Product)
                .ThenInclude(p => p.Category)
                .FirstOrDefaultAsync(c => c.Id == cartItemId && c.UserId == userId);

            if (cartItem == null)
            {
                throw new ArgumentException("Cart item not found");
            }

            // Check stock availability
            if (request.Quantity > cartItem.Product.Stock)
            {
                throw new ArgumentException($"Không đủ hàng trong kho. Số lượng có sẵn: {cartItem.Product.Stock}");
            }

            cartItem.Quantity = request.Quantity;
            cartItem.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new CartDto
            {
                Id = cartItem.Id,
                UserId = cartItem.UserId,
                ProductId = cartItem.ProductId,
                Quantity = cartItem.Quantity,
                CreatedAt = cartItem.CreatedAt,
                UpdatedAt = cartItem.UpdatedAt,
                Product = new ProductDto
                {
                    Id = cartItem.Product.Id,
                    Name = cartItem.Product.Name,
                    Description = cartItem.Product.Description,
                    Price = cartItem.Product.Price,
                    SalePrice = cartItem.Product.SalePrice,
                    SKU = cartItem.Product.SKU,
                    Stock = cartItem.Product.Stock,
                    ImageUrl = cartItem.Product.ImageUrl,
                    IsActive = cartItem.Product.IsActive,
                    CategoryId = cartItem.Product.CategoryId,
                    Category = cartItem.Product.Category != null ? new CategoryDto
                    {
                        Id = cartItem.Product.Category.Id,
                        Name = cartItem.Product.Category.Name,
                        Description = cartItem.Product.Category.Description,
                        IsActive = cartItem.Product.Category.IsActive
                    } : null
                }
            };
        }

        public async Task<bool> RemoveFromCartAsync(int userId, int cartItemId)
        {
            var cartItem = await _context.Carts
                .FirstOrDefaultAsync(c => c.Id == cartItemId && c.UserId == userId);

            if (cartItem == null)
            {
                return false;
            }

            _context.Carts.Remove(cartItem);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> ClearCartAsync(int userId)
        {
            var cartItems = await _context.Carts
                .Where(c => c.UserId == userId)
                .ToListAsync();

            if (!cartItems.Any())
            {
                return false;
            }

            _context.Carts.RemoveRange(cartItems);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> CartItemExistsAsync(int userId, int productId)
        {
            return await _context.Carts
                .AnyAsync(c => c.UserId == userId && c.ProductId == productId);
        }
    }
}
