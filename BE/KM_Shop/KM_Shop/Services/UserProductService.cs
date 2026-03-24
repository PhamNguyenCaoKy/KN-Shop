using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class UserProductService : IUserProductService
    {
        private readonly ApplicationDbContext _context;

        public UserProductService(ApplicationDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Lấy tất cả category IDs bao gồm category chính và tất cả children (recursive)
        /// </summary>
        private async Task<List<int>> GetAllCategoryIdsIncludingChildrenAsync(int categoryId)
        {
            var categoryIds = new List<int> { categoryId };
            
            // Lấy tất cả categories
            var allCategories = await _context.Categories
                .Where(c => c.IsActive)
                .ToListAsync();
            
            // Tạo dictionary để dễ lookup
            var categoryDict = allCategories.ToDictionary(c => c.Id);
            var childrenDict = allCategories
                .Where(c => c.ParentId.HasValue)
                .GroupBy(c => c.ParentId!.Value)
                .ToDictionary(g => g.Key, g => g.Select(c => c.Id).ToList());
            
            // Recursive function để lấy tất cả children
            void AddChildren(int parentId)
            {
                if (childrenDict.ContainsKey(parentId))
                {
                    foreach (var childId in childrenDict[parentId])
                    {
                        if (!categoryIds.Contains(childId))
                        {
                            categoryIds.Add(childId);
                            AddChildren(childId); // Recursive
                        }
                    }
                }
            }
            
            // Bắt đầu từ category chính
            AddChildren(categoryId);
            
            return categoryIds;
        }

        public async Task<UserProductListResponse> GetProductsAsync(ProductSearchRequest request)
        {
            var query = _context.Products
                .Include(p => p.Category)
                .Where(p => p.IsActive)
                .Where(p => !p.IsDeleted) // Chỉ lấy products chưa bị xóa mềm
                .Where(p => !_context.FlashSaleProducts
                    .Any(fsp => fsp.ProductId == p.Id
                        && fsp.FlashSale.IsActive
                        && DateTime.UtcNow >= fsp.FlashSale.StartTime
                        && DateTime.UtcNow <= fsp.FlashSale.EndTime))
                .AsQueryable();

            // Apply search filter
            if (!string.IsNullOrEmpty(request.Search))
            {
                query = query.Where(p => p.Name.Contains(request.Search) || 
                                       (p.Description != null && p.Description.Contains(request.Search)) ||
                                       (p.Brand != null && p.Brand.Contains(request.Search)));
            }

            // Apply category filter - bao gồm cả category chính và tất cả category con
            if (request.CategoryId.HasValue)
            {
                var categoryIds = await GetAllCategoryIdsIncludingChildrenAsync(request.CategoryId.Value);
                query = query.Where(p => categoryIds.Contains(p.CategoryId));
            }

            // Apply brand filter
            if (!string.IsNullOrEmpty(request.Brand))
            {
                query = query.Where(p => p.Brand == request.Brand);
            }

            // Apply price range filter
            if (request.MinPrice.HasValue)
            {
                query = query.Where(p => p.Price >= request.MinPrice.Value);
            }

            if (request.MaxPrice.HasValue)
            {
                query = query.Where(p => p.Price <= request.MaxPrice.Value);
            }

            // Apply featured filter
            if (request.IsFeatured.HasValue)
            {
                query = query.Where(p => p.IsFeatured == request.IsFeatured.Value);
            }

            // Apply sorting
            query = ApplySorting(query, request.SortBy, request.SortOrder);

            // Get total count
            var totalCount = await query.CountAsync();

            // Apply pagination
            var products = await query
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .Skip((request.Page - 1) * request.PageSize)
                .Take(request.PageSize)
                .ToListAsync();

            var productResponses = products.Select(p => new UserProductResponse
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                ImageUrl = p.ImageUrl,
                Price = p.Price,
                SalePrice = p.SalePrice,
                DiscountPercentage = p.SalePrice.HasValue ? 
                    Math.Round((decimal)((p.Price - p.SalePrice.Value) / p.Price * 100), 2) : null,
                Stock = p.Stock,
                CategoryId = p.CategoryId,
                CategoryName = p.Category.Name,
                IsFeatured = p.IsFeatured,
                SKU = p.SKU,
                Brand = p.Brand,
                Weight = p.Weight,
                Unit = p.Unit,
                CreatedAt = p.CreatedAt,
                Attributes = p.Attributes.Select(a => new ProductAttributeDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Value = a.Value
                }).ToList(),
                Configurations = p.Configurations.Select(c => new ProductConfigurationDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Value = c.Value
                }).ToList()
            }).ToList();

            var totalPages = (int)Math.Ceiling((double)totalCount / request.PageSize);

            return new UserProductListResponse
            {
                Products = productResponses,
                TotalCount = totalCount,
                Page = request.Page,
                PageSize = request.PageSize,
                TotalPages = totalPages
            };
        }

        public async Task<UserProductResponse?> GetProductByIdAsync(int id)
        {
            var product = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .FirstOrDefaultAsync(p => p.Id == id && p.IsActive && !p.IsDeleted);

            if (product == null)
                return null;

            return new UserProductResponse
            {
                Id = product.Id,
                Name = product.Name,
                Description = product.Description,
                ImageUrl = product.ImageUrl,
                Price = product.Price,
                SalePrice = product.SalePrice,
                DiscountPercentage = product.SalePrice.HasValue ? 
                    Math.Round((decimal)((product.Price - product.SalePrice.Value) / product.Price * 100), 2) : null,
                Stock = product.Stock,
                CategoryId = product.CategoryId,
                CategoryName = product.Category.Name,
                IsFeatured = product.IsFeatured,
                SKU = product.SKU,
                Brand = product.Brand,
                Weight = product.Weight,
                Unit = product.Unit,
                CreatedAt = product.CreatedAt,
                Attributes = product.Attributes.Select(a => new ProductAttributeDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Value = a.Value
                }).ToList(),
                Configurations = product.Configurations.Select(c => new ProductConfigurationDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Value = c.Value
                }).ToList()
            };
        }

        public async Task<List<UserProductResponse>> GetFeaturedProductsAsync(int count = 8)
        {
            var products = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .Where(p => p.IsActive && p.IsFeatured && !p.IsDeleted)
                .Where(p => !_context.FlashSaleProducts
                    .Any(fsp => fsp.ProductId == p.Id
                        && fsp.FlashSale.IsActive
                        && DateTime.UtcNow >= fsp.FlashSale.StartTime
                        && DateTime.UtcNow <= fsp.FlashSale.EndTime))
                .OrderByDescending(p => p.CreatedAt)
                .Take(count)
                .ToListAsync();

            return products.Select(p => new UserProductResponse
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                ImageUrl = p.ImageUrl,
                Price = p.Price,
                SalePrice = p.SalePrice,
                DiscountPercentage = p.SalePrice.HasValue ? 
                    Math.Round((decimal)((p.Price - p.SalePrice.Value) / p.Price * 100), 2) : null,
                Stock = p.Stock,
                CategoryId = p.CategoryId,
                CategoryName = p.Category.Name,
                IsFeatured = p.IsFeatured,
                SKU = p.SKU,
                Brand = p.Brand,
                Weight = p.Weight,
                Unit = p.Unit,
                CreatedAt = p.CreatedAt,
                Attributes = p.Attributes.Select(a => new ProductAttributeDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Value = a.Value
                }).ToList(),
                Configurations = p.Configurations.Select(c => new ProductConfigurationDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Value = c.Value
                }).ToList()
            }).ToList();
        }

        public async Task<List<UserProductResponse>> GetRelatedProductsAsync(int productId, int count = 4)
        {
            // Get the current product's category
            var currentProduct = await _context.Products
                .FirstOrDefaultAsync(p => p.Id == productId);

            if (currentProduct == null)
                return new List<UserProductResponse>();

            var relatedProducts = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .Where(p => p.IsActive && 
                           !p.IsDeleted &&
                           p.CategoryId == currentProduct.CategoryId && 
                           p.Id != productId)
                .OrderByDescending(p => p.CreatedAt)
                .Take(count)
                .ToListAsync();

            return relatedProducts.Select(p => new UserProductResponse
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                ImageUrl = p.ImageUrl,
                Price = p.Price,
                SalePrice = p.SalePrice,
                DiscountPercentage = p.SalePrice.HasValue ? 
                    Math.Round((decimal)((p.Price - p.SalePrice.Value) / p.Price * 100), 2) : null,
                Stock = p.Stock,
                CategoryId = p.CategoryId,
                CategoryName = p.Category.Name,
                IsFeatured = p.IsFeatured,
                SKU = p.SKU,
                Brand = p.Brand,
                Weight = p.Weight,
                Unit = p.Unit,
                CreatedAt = p.CreatedAt,
                Attributes = p.Attributes.Select(a => new ProductAttributeDto
                {
                    Id = a.Id,
                    Name = a.Name,
                    Value = a.Value
                }).ToList(),
                Configurations = p.Configurations.Select(c => new ProductConfigurationDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    Value = c.Value
                }).ToList()
            }).ToList();
        }

        public async Task<UserCategoryTreeResponse> GetCategoryTreeAsync()
        {
            var allCategories = await _context.Categories
                .Where(c => c.IsActive)
                .Include(c => c.Parent)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .ToListAsync();

            var categoryDict = allCategories.ToDictionary(c => c.Id, c => new UserCategoryResponse
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ImageUrl = c.ImageUrl,
                ParentId = c.ParentId,
                ParentName = c.Parent?.Name,
                IsElectronics = c.IsElectronics,
                SortOrder = c.SortOrder,
                Children = new List<UserCategoryResponse>()
            });

            var rootCategories = new List<UserCategoryResponse>();

            foreach (var category in categoryDict.Values)
            {
                if (category.ParentId == null)
                {
                    rootCategories.Add(category);
                }
                else if (categoryDict.ContainsKey(category.ParentId.Value))
                {
                    categoryDict[category.ParentId.Value].Children.Add(category);
                }
            }

            return new UserCategoryTreeResponse
            {
                Categories = rootCategories
            };
        }

        public async Task<List<UserCategoryResponse>> GetAllCategoriesAsync()
        {
            var categories = await _context.Categories
                .Where(c => c.IsActive)
                .Include(c => c.Parent)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .Select(c => new UserCategoryResponse
                {
                    Id = c.Id,
                    Name = c.Name,
                    Description = c.Description,
                    ImageUrl = c.ImageUrl,
                    ParentId = c.ParentId,
                    ParentName = c.Parent != null ? c.Parent.Name : null,
                    IsElectronics = c.IsElectronics,
                    SortOrder = c.SortOrder
                })
                .ToListAsync();

            return categories;
        }

        public async Task<List<string>> GetBrandsAsync()
        {
            var brands = await _context.Products
                .Where(p => p.IsActive && !string.IsNullOrEmpty(p.Brand))
                .Select(p => p.Brand!)
                .Distinct()
                .OrderBy(b => b)
                .ToListAsync();

            return brands;
        }

        private IQueryable<Product> ApplySorting(IQueryable<Product> query, string? sortBy, string? sortOrder)
        {
            var isDescending = sortOrder?.ToLower() == "desc";

            return sortBy?.ToLower() switch
            {
                "name" => isDescending ? query.OrderByDescending(p => p.Name) : query.OrderBy(p => p.Name),
                "price" => isDescending ? query.OrderByDescending(p => p.Price) : query.OrderBy(p => p.Price),
                "createdAt" => isDescending ? query.OrderByDescending(p => p.CreatedAt) : query.OrderBy(p => p.CreatedAt),
                "featured" => isDescending ? query.OrderByDescending(p => p.IsFeatured) : query.OrderBy(p => p.IsFeatured),
                _ => query.OrderByDescending(p => p.CreatedAt)
            };
        }
    }
}

