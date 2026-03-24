using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class FlashSaleService : IFlashSaleService
    {
        private readonly ApplicationDbContext _context;

        public FlashSaleService(ApplicationDbContext context)
        {
            _context = context;
        }

        // Admin methods
        public async Task<FlashSaleListResponse> GetFlashSalesAsync(int page = 1, int pageSize = 10, string? search = null, bool? isActive = null)
        {
            var query = _context.FlashSales
                .Include(fs => fs.FlashSaleProducts)
                .AsQueryable();

            // Apply filters
            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(fs => fs.Name.Contains(search) || 
                                       (fs.Description != null && fs.Description.Contains(search)));
            }

            if (isActive.HasValue)
            {
                query = query.Where(fs => fs.IsActive == isActive.Value);
            }

            // Get total count
            var totalCount = await query.CountAsync();

            // Apply pagination
            var flashSales = await query
                .OrderByDescending(fs => fs.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(fs => new FlashSaleResponse
                {
                    Id = fs.Id,
                    Name = fs.Name,
                    Description = fs.Description,
                    StartTime = fs.StartTime,
                    EndTime = fs.EndTime,
                    IsActive = fs.IsActive,
                    IsOngoing = DateTime.UtcNow >= fs.StartTime && DateTime.UtcNow <= fs.EndTime,
                    TotalProducts = fs.FlashSaleProducts.Count,
                    CreatedAt = fs.CreatedAt,
                    UpdatedAt = fs.UpdatedAt
                })
                .ToListAsync();

            var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

            return new FlashSaleListResponse
            {
                FlashSales = flashSales,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task<FlashSaleDetailResponse?> GetFlashSaleByIdAsync(int id)
        {
            var flashSale = await _context.FlashSales
                .Include(fs => fs.FlashSaleProducts)
                    .ThenInclude(fsp => fsp.Product)
                        .ThenInclude(p => p.Category)
                .FirstOrDefaultAsync(fs => fs.Id == id);

            if (flashSale == null)
                return null;

            var products = flashSale.FlashSaleProducts.Select(fsp => new FlashSaleProductResponse
            {
                Id = fsp.Id,
                FlashSaleId = fsp.FlashSaleId,
                ProductId = fsp.ProductId,
                ProductName = fsp.Product.Name,
                ProductImage = fsp.Product.ImageUrl,
                OriginalPrice = fsp.Product.Price,
                SalePrice = fsp.Product.SalePrice == null ? fsp.Product.Price * (100 - fsp.DiscountPercentage) / 100 : (decimal)fsp.Product.SalePrice * (100 - fsp.DiscountPercentage) / 100,
                DiscountPercentage = fsp.DiscountPercentage,
                Quantity = fsp.Quantity,
                SoldQuantity = fsp.SoldQuantity,
                RemainingQuantity = fsp.Quantity - fsp.SoldQuantity,
                CreatedAt = fsp.CreatedAt,
                UpdatedAt = fsp.UpdatedAt
            }).ToList();

            return new FlashSaleDetailResponse
            {
                Id = flashSale.Id,
                Name = flashSale.Name,
                Description = flashSale.Description,
                StartTime = flashSale.StartTime,
                EndTime = flashSale.EndTime,
                IsActive = flashSale.IsActive,
                IsOngoing = DateTime.UtcNow >= flashSale.StartTime && DateTime.UtcNow <= flashSale.EndTime,
                TotalProducts = flashSale.FlashSaleProducts.Count,
                CreatedAt = flashSale.CreatedAt,
                UpdatedAt = flashSale.UpdatedAt,
                Products = products
            };
        }

        public async Task<FlashSaleResponse> CreateFlashSaleAsync(CreateFlashSaleRequest request)
        {
            // Validate time range
            if (request.EndTime <= request.StartTime)
            {
                throw new ArgumentException("Thời gian kết thúc phải sau thời gian bắt đầu");
            }

            // Check for overlapping flash sales
            var overlappingFlashSales = await _context.FlashSales
                .Where(fs => fs.IsActive &&
                            ((fs.StartTime <= request.StartTime && request.StartTime <= fs.EndTime) ||
                             (fs.StartTime <= request.EndTime && request.EndTime <= fs.EndTime) ||
                             (request.StartTime <= fs.StartTime && fs.EndTime <= request.EndTime)))
                .CountAsync();

            if (overlappingFlashSales > 0)
            {
                throw new ArgumentException("Flash sale này trùng với một flash sale khác đang hoạt động");
            }

            var flashSale = new FlashSale
            {
                Name = request.Name,
                Description = request.Description,
                StartTime = request.StartTime,
                EndTime = request.EndTime,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.FlashSales.Add(flashSale);
            await _context.SaveChangesAsync();

            return new FlashSaleResponse
            {
                Id = flashSale.Id,
                Name = flashSale.Name,
                Description = flashSale.Description,
                StartTime = flashSale.StartTime,
                EndTime = flashSale.EndTime,
                IsActive = flashSale.IsActive,
                IsOngoing = DateTime.UtcNow >= flashSale.StartTime && DateTime.UtcNow <= flashSale.EndTime,
                TotalProducts = 0,
                CreatedAt = flashSale.CreatedAt,
                UpdatedAt = flashSale.UpdatedAt
            };
        }

        public async Task<FlashSaleResponse?> UpdateFlashSaleAsync(int id, UpdateFlashSaleRequest request)
        {
            var flashSale = await _context.FlashSales.FindAsync(id);
            if (flashSale == null)
                return null;

            // Validate time range
            if (request.EndTime <= request.StartTime)
            {
                throw new ArgumentException("Thời gian kết thúc phải sau thời gian bắt đầu");
            }

            // Check for overlapping flash sales (excluding current)
            var overlappingFlashSales = await _context.FlashSales
                .Where(fs => fs.Id != id && fs.IsActive &&
                            ((fs.StartTime <= request.StartTime && request.StartTime <= fs.EndTime) ||
                             (fs.StartTime <= request.EndTime && request.EndTime <= fs.EndTime) ||
                             (request.StartTime <= fs.StartTime && fs.EndTime <= request.EndTime)))
                .CountAsync();

            if (overlappingFlashSales > 0)
            {
                throw new ArgumentException("Flash sale này trùng với một flash sale khác đang hoạt động");
            }

            flashSale.Name = request.Name;
            flashSale.Description = request.Description;
            flashSale.StartTime = request.StartTime;
            flashSale.EndTime = request.EndTime;
            flashSale.IsActive = request.IsActive;
            flashSale.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            // Get total products
            var totalProducts = await _context.FlashSaleProducts
                .Where(fsp => fsp.FlashSaleId == id)
                .CountAsync();

            return new FlashSaleResponse
            {
                Id = flashSale.Id,
                Name = flashSale.Name,
                Description = flashSale.Description,
                StartTime = flashSale.StartTime,
                EndTime = flashSale.EndTime,
                IsActive = flashSale.IsActive,
                IsOngoing = DateTime.UtcNow >= flashSale.StartTime && DateTime.UtcNow <= flashSale.EndTime,
                TotalProducts = totalProducts,
                CreatedAt = flashSale.CreatedAt,
                UpdatedAt = flashSale.UpdatedAt
            };
        }

        public async Task<bool> DeleteFlashSaleAsync(int id)
        {
            var flashSale = await _context.FlashSales.FindAsync(id);
            if (flashSale == null)
                return false;

            // Check if flash sale has started
            if (DateTime.UtcNow >= flashSale.StartTime)
            {
                throw new InvalidOperationException("Không thể xóa flash sale đã bắt đầu hoặc đã kết thúc");
            }

            _context.FlashSales.Remove(flashSale);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ToggleFlashSaleStatusAsync(int id)
        {
            var flashSale = await _context.FlashSales.FindAsync(id);
            if (flashSale == null)
                return false;

            flashSale.IsActive = !flashSale.IsActive;
            flashSale.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<FlashSaleProductResponse> AddProductToFlashSaleAsync(int flashSaleId, AddProductToFlashSaleRequest request)
        {
            // Check if flash sale exists
            var flashSale = await _context.FlashSales.FindAsync(flashSaleId);
            if (flashSale == null)
            {
                throw new ArgumentException("Flash sale không tồn tại");
            }

            // Check if product exists and is active
            var product = await _context.Products
                .Include(p => p.Category)
                .FirstOrDefaultAsync(p => p.Id == request.ProductId);
            if (product == null || !product.IsActive)
            {
                throw new ArgumentException("Sản phẩm không tồn tại hoặc không hoạt động");
            }

            // Check if product is already in flash sale
            var existingProduct = await _context.FlashSaleProducts
                .FirstOrDefaultAsync(fsp => fsp.FlashSaleId == flashSaleId && fsp.ProductId == request.ProductId);
            if (existingProduct != null)
            {
                throw new ArgumentException("Sản phẩm đã có trong flash sale này");
            }

            // Validate quantity
            if (request.Quantity > product.Stock)
            {
                throw new ArgumentException("Số lượng flash sale không được vượt quá số lượng tồn kho");
            }

            // Validate discount percentage
            if (request.DiscountPercentage < 1 || request.DiscountPercentage > 100)
            {
                throw new ArgumentException("Phần trăm giảm giá phải từ 1% đến 100%");
            }

            var flashSaleProduct = new FlashSaleProduct
            {
                FlashSaleId = flashSaleId,
                ProductId = request.ProductId,
                DiscountPercentage = request.DiscountPercentage,
                Quantity = request.Quantity,
                SoldQuantity = 0,
                CreatedAt = DateTime.UtcNow
            };

            _context.FlashSaleProducts.Add(flashSaleProduct);
            await _context.SaveChangesAsync();

            return new FlashSaleProductResponse
            {
                Id = flashSaleProduct.Id,
                FlashSaleId = flashSaleProduct.FlashSaleId,
                ProductId = flashSaleProduct.ProductId,
                ProductName = product.Name,
                ProductImage = product.ImageUrl,
                OriginalPrice = product.Price,
                SalePrice = product.Price * (100 - request.DiscountPercentage) / 100,
                DiscountPercentage = request.DiscountPercentage,
                Quantity = request.Quantity,
                SoldQuantity = 0,
                RemainingQuantity = request.Quantity,
                CreatedAt = flashSaleProduct.CreatedAt,
                UpdatedAt = flashSaleProduct.UpdatedAt
            };
        }

        public async Task<FlashSaleProductResponse?> UpdateFlashSaleProductAsync(int flashSaleId, int productId, UpdateFlashSaleProductRequest request)
        {
            var flashSaleProduct = await _context.FlashSaleProducts
                .Include(fsp => fsp.Product)
                    .ThenInclude(p => p.Category)
                .FirstOrDefaultAsync(fsp => fsp.FlashSaleId == flashSaleId && fsp.ProductId == productId);

            if (flashSaleProduct == null)
                return null;

            // Validate quantity
            if (request.Quantity > flashSaleProduct.Product.Stock)
            {
                throw new ArgumentException("Số lượng flash sale không được vượt quá số lượng tồn kho");
            }

            // Check if quantity is less than sold
            if (request.Quantity < flashSaleProduct.SoldQuantity)
            {
                throw new ArgumentException("Số lượng không được nhỏ hơn số lượng đã bán");
            }

            // Validate discount percentage
            if (request.DiscountPercentage < 1 || request.DiscountPercentage > 100)
            {
                throw new ArgumentException("Phần trăm giảm giá phải từ 1% đến 100%");
            }

            flashSaleProduct.DiscountPercentage = request.DiscountPercentage;
            flashSaleProduct.Quantity = request.Quantity;
            flashSaleProduct.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new FlashSaleProductResponse
            {
                Id = flashSaleProduct.Id,
                FlashSaleId = flashSaleProduct.FlashSaleId,
                ProductId = flashSaleProduct.ProductId,
                ProductName = flashSaleProduct.Product.Name,
                ProductImage = flashSaleProduct.Product.ImageUrl,
                OriginalPrice = flashSaleProduct.Product.Price,
                SalePrice = flashSaleProduct.Product.Price * (100 - request.DiscountPercentage) / 100,
                DiscountPercentage = request.DiscountPercentage,
                Quantity = request.Quantity,
                SoldQuantity = flashSaleProduct.SoldQuantity,
                RemainingQuantity = request.Quantity - flashSaleProduct.SoldQuantity,
                CreatedAt = flashSaleProduct.CreatedAt,
                UpdatedAt = flashSaleProduct.UpdatedAt
            };
        }

        public async Task<bool> RemoveProductFromFlashSaleAsync(int flashSaleId, int productId)
        {
            var flashSaleProduct = await _context.FlashSaleProducts
                .FirstOrDefaultAsync(fsp => fsp.FlashSaleId == flashSaleId && fsp.ProductId == productId);

            if (flashSaleProduct == null)
                return false;

            _context.FlashSaleProducts.Remove(flashSaleProduct);
            await _context.SaveChangesAsync();
            return true;
        }

        // User methods
        public async Task<List<FlashSaleResponse>> GetActiveFlashSalesAsync()
        {
            var flashSales = await _context.FlashSales
                .Where(fs => fs.IsActive && DateTime.UtcNow <= fs.EndTime)
                .Include(fs => fs.FlashSaleProducts)
                .OrderBy(fs => fs.StartTime)
                .Select(fs => new FlashSaleResponse
                {
                    Id = fs.Id,
                    Name = fs.Name,
                    Description = fs.Description,
                    StartTime = fs.StartTime,
                    EndTime = fs.EndTime,
                    IsActive = fs.IsActive,
                    IsOngoing = DateTime.UtcNow >= fs.StartTime && DateTime.UtcNow <= fs.EndTime,
                    TotalProducts = fs.FlashSaleProducts.Count,
                    CreatedAt = fs.CreatedAt,
                    UpdatedAt = fs.UpdatedAt
                })
                .ToListAsync();

            return flashSales;
        }

        public async Task<List<UserFlashSaleProductResponse>> GetFlashSaleProductsAsync(int flashSaleId)
        {
            var flashSale = await _context.FlashSales.FindAsync(flashSaleId);
            if (flashSale == null)
                return new List<UserFlashSaleProductResponse>();

            var products = await _context.FlashSaleProducts
                .Include(fsp => fsp.Product)
                    .ThenInclude(p => p.Category)
                .Include(fsp => fsp.FlashSale)
                .Where(fsp => fsp.FlashSaleId == flashSaleId && fsp.Product.IsActive && !fsp.Product.IsDeleted)
                .Select(fsp => new UserFlashSaleProductResponse
                {
                    Id = fsp.Id,
                    FlashSaleId = fsp.FlashSaleId,
                    FlashSaleName = fsp.FlashSale.Name,
                    ProductId = fsp.ProductId,
                    ProductName = fsp.Product.Name,
                    ProductDescription = fsp.Product.Description,
                    ProductImage = fsp.Product.ImageUrl,
                    OriginalPrice = fsp.Product.Price,
                    SalePrice = fsp.Product.Price * (100 - fsp.DiscountPercentage) / 100,
                    DiscountPercentage = fsp.DiscountPercentage,
                    AvailableQuantity = fsp.Quantity - fsp.SoldQuantity,
                    FlashSaleEndTime = fsp.FlashSale.EndTime,
                    IsEnded = DateTime.UtcNow > fsp.FlashSale.EndTime,
                    TimeRemaining = DateTime.UtcNow <= fsp.FlashSale.EndTime 
                        ? fsp.FlashSale.EndTime - DateTime.UtcNow 
                        : null
                })
                .ToListAsync();

            return products;
        }

        public async Task<UserFlashSaleProductResponse?> GetFlashSaleProductByIdAsync(int productId)
        {
            var flashSaleProduct = await _context.FlashSaleProducts
                .Include(fsp => fsp.Product)
                    .ThenInclude(p => p.Category)
                .Include(fsp => fsp.FlashSale)
                .Where(fsp => fsp.ProductId == productId && fsp.Product.IsActive && !fsp.Product.IsDeleted)
                .OrderByDescending(fsp => fsp.FlashSale.EndTime)
                .FirstOrDefaultAsync();

            if (flashSaleProduct == null)
                return null;

            return new UserFlashSaleProductResponse
            {
                Id = flashSaleProduct.Id,
                FlashSaleId = flashSaleProduct.FlashSaleId,
                FlashSaleName = flashSaleProduct.FlashSale.Name,
                ProductId = flashSaleProduct.ProductId,
                ProductName = flashSaleProduct.Product.Name,
                ProductDescription = flashSaleProduct.Product.Description,
                ProductImage = flashSaleProduct.Product.ImageUrl,
                OriginalPrice = flashSaleProduct.Product.Price,
                SalePrice = flashSaleProduct.Product.Price * (100 - flashSaleProduct.DiscountPercentage) / 100,
                DiscountPercentage = flashSaleProduct.DiscountPercentage,
                AvailableQuantity = flashSaleProduct.Quantity - flashSaleProduct.SoldQuantity,
                FlashSaleEndTime = flashSaleProduct.FlashSale.EndTime,
                IsEnded = DateTime.UtcNow > flashSaleProduct.FlashSale.EndTime,
                TimeRemaining = DateTime.UtcNow <= flashSaleProduct.FlashSale.EndTime 
                    ? flashSaleProduct.FlashSale.EndTime - DateTime.UtcNow 
                    : null
            };
        }

        public async Task<List<UserFlashSaleProductResponse>> GetAllActiveFlashSaleProductsAsync()
        {
            var products = await _context.FlashSaleProducts
                .Include(fsp => fsp.Product)
                    .ThenInclude(p => p.Category)
                .Include(fsp => fsp.FlashSale)
                .Where(fsp => fsp.FlashSale.IsActive && 
                              DateTime.UtcNow >= fsp.FlashSale.StartTime && 
                              DateTime.UtcNow <= fsp.FlashSale.EndTime &&
                              fsp.Product.IsActive &&
                              !fsp.Product.IsDeleted &&
                              (fsp.Quantity - fsp.SoldQuantity) > 0)
                .Select(fsp => new UserFlashSaleProductResponse
                {
                    Id = fsp.Id,
                    FlashSaleId = fsp.FlashSaleId,
                    FlashSaleName = fsp.FlashSale.Name,
                    ProductId = fsp.ProductId,
                    ProductName = fsp.Product.Name,
                    ProductDescription = fsp.Product.Description,
                    ProductImage = fsp.Product.ImageUrl,
                    OriginalPrice = fsp.Product.SalePrice == null ? fsp.Product.Price : (decimal)fsp.Product.SalePrice,
                    SalePrice = fsp.Product.SalePrice == null ? fsp.Product.Price * (100 - fsp.DiscountPercentage) / 100 : (decimal)fsp.Product.SalePrice * (100 - fsp.DiscountPercentage) / 100,
                    DiscountPercentage = fsp.DiscountPercentage,
                    AvailableQuantity = fsp.Quantity - fsp.SoldQuantity,
                    FlashSaleEndTime = fsp.FlashSale.EndTime,
                    IsEnded = false,
                    TimeRemaining = fsp.FlashSale.EndTime - DateTime.UtcNow
                })
                .OrderByDescending(p => p.FlashSaleEndTime)
                .ToListAsync();

            return products;
        }

        public async Task<bool> DecrementFlashSaleStockAsync(int productId, int quantity)
        {
            var flashSaleProduct = await _context.FlashSaleProducts
                .FromSqlRaw(@"
                    SELECT fsp.*
                    FROM FlashSaleProducts fsp WITH (UPDLOCK, ROWLOCK)
                    INNER JOIN FlashSales fs ON fsp.FlashSaleId = fs.Id
                    WHERE fsp.ProductId = {0}
                    AND fs.IsActive = 1
                    AND GETUTCDATE() >= fs.StartTime
                    AND GETUTCDATE() <= fs.EndTime
                    AND (fsp.Quantity - fsp.SoldQuantity) >= {1}",
                    productId, quantity)
                .Include(fsp => fsp.FlashSale)
                .FirstOrDefaultAsync();

            if (flashSaleProduct == null)
            {
                return false;
            }

            flashSaleProduct.SoldQuantity += quantity;
            flashSaleProduct.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<decimal?> GetActiveFlashSalePriceAsync(int productId)
        {
            var flashSaleProduct = await _context.FlashSaleProducts
                .Include(fsp => fsp.Product)
                .Include(fsp => fsp.FlashSale)
                .Where(fsp => fsp.ProductId == productId
                    && fsp.FlashSale.IsActive
                    && DateTime.UtcNow >= fsp.FlashSale.StartTime
                    && DateTime.UtcNow <= fsp.FlashSale.EndTime
                    && fsp.Product.IsActive
                    && !fsp.Product.IsDeleted
                    && (fsp.Quantity - fsp.SoldQuantity) > 0)
                .FirstOrDefaultAsync();

            if (flashSaleProduct == null)
                return null;

            return flashSaleProduct.Product.Price * (100 - flashSaleProduct.DiscountPercentage) / 100;
        }
    }
}


