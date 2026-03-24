using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class WishlistService : IWishlistService
    {
        private readonly ApplicationDbContext _context;

        public WishlistService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<List<WishlistItemResponse>> GetUserWishlistAsync(int userId)
        {
            var wishlistItems = await _context.WishlistItems
                .Where(w => w.UserId == userId)
                .Include(w => w.Product)
                .ThenInclude(p => p.Category)
                .Where(w => w.Product != null && !w.Product.IsDeleted && w.Product.IsActive) // Chỉ lấy products chưa bị xóa và đang active
                .OrderByDescending(w => w.CreatedAt)
                .ToListAsync();
            
            // Xóa các wishlist items có product đã bị xóa hoặc inactive
            var itemsToRemove = await _context.WishlistItems
                .Where(w => w.UserId == userId)
                .Include(w => w.Product)
                .Where(w => w.Product == null || w.Product.IsDeleted || !w.Product.IsActive)
                .ToListAsync();
            
            if (itemsToRemove.Any())
            {
                _context.WishlistItems.RemoveRange(itemsToRemove);
                await _context.SaveChangesAsync();
            }

            return wishlistItems.Select(w => new WishlistItemResponse
            {
                Id = w.Id,
                ProductId = w.ProductId,
                ProductName = w.Product.Name,
                ProductImageUrl = w.Product.ImageUrl,
                ProductPrice = w.Product.Price,
                ProductSalePrice = w.Product.SalePrice,
                ProductStock = w.Product.Stock,
                ProductIsActive = w.Product.IsActive,
                ProductSKU = w.Product.SKU,
                CategoryName = w.Product.Category?.Name,
                CreatedAt = w.CreatedAt
            }).ToList();
        }

        public async Task<WishlistItemResponse> AddToWishlistAsync(int userId, AddToWishlistRequest request)
        {
            // Check if product exists, is active and not deleted
            var product = await _context.Products
                .Include(p => p.Category)
                .FirstOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive && !p.IsDeleted);

            if (product == null)
            {
                throw new ArgumentException("Product not found, inactive or deleted");
            }

            // Check if product is already in wishlist
            var existingWishlistItem = await _context.WishlistItems
                .FirstOrDefaultAsync(w => w.UserId == userId && w.ProductId == request.ProductId);

            if (existingWishlistItem != null)
            {
                throw new InvalidOperationException("Product already in wishlist");
            }

            // Create new wishlist item
            var wishlistItem = new WishlistItem
            {
                UserId = userId,
                ProductId = request.ProductId,
                CreatedAt = DateTime.UtcNow
            };

            _context.WishlistItems.Add(wishlistItem);
            await _context.SaveChangesAsync();

            return new WishlistItemResponse
            {
                Id = wishlistItem.Id,
                ProductId = wishlistItem.ProductId,
                ProductName = product.Name,
                ProductImageUrl = product.ImageUrl,
                ProductPrice = product.Price,
                ProductSalePrice = product.SalePrice,
                ProductStock = product.Stock,
                ProductIsActive = product.IsActive,
                ProductSKU = product.SKU,
                CategoryName = product.Category?.Name,
                CreatedAt = wishlistItem.CreatedAt
            };
        }

        public async Task<bool> RemoveFromWishlistAsync(int userId, int wishlistItemId)
        {
            var wishlistItem = await _context.WishlistItems
                .FirstOrDefaultAsync(w => w.Id == wishlistItemId && w.UserId == userId);

            if (wishlistItem == null)
            {
                return false;
            }

            _context.WishlistItems.Remove(wishlistItem);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> RemoveFromWishlistByProductIdAsync(int userId, int productId)
        {
            var wishlistItem = await _context.WishlistItems
                .FirstOrDefaultAsync(w => w.UserId == userId && w.ProductId == productId);

            if (wishlistItem == null)
            {
                return false;
            }

            _context.WishlistItems.Remove(wishlistItem);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> IsInWishlistAsync(int userId, int productId)
        {
            return await _context.WishlistItems
                .AnyAsync(w => w.UserId == userId && w.ProductId == productId);
        }
    }
}

