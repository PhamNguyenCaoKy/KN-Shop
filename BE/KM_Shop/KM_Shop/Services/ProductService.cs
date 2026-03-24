using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;
using KM_Shop.Helpers;

namespace KM_Shop.Services
{
    public class ProductService : IProductService
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public ProductService(ApplicationDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        public async Task<ProductListResponse> GetProductsAsync(int page = 1, int pageSize = 10, string? search = null, int? categoryId = null, bool? isActive = null)
        {
            var query = _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Where(p => !p.IsDeleted) // Chỉ lấy products chưa bị xóa mềm
                .AsQueryable();

            // Apply filters
            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(p => p.Name.Contains(search) || 
                                       (p.Description != null && p.Description.Contains(search)) ||
                                       (p.Brand != null && p.Brand.Contains(search)));
            }

            if (categoryId.HasValue)
            {
                query = query.Where(p => p.CategoryId == categoryId.Value);
            }

            if (isActive.HasValue)
            {
                query = query.Where(p => p.IsActive == isActive.Value);
            }

            // Get total count
            var totalCount = await query.CountAsync();

            // Apply pagination
            var products = await query
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .OrderByDescending(p => p.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var productResponses = products.Select(p => new ProductResponse
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                ImageUrl = p.ImageUrl,
                Price = p.Price,
                SalePrice = p.SalePrice,
                Stock = p.Stock,
                CategoryId = p.CategoryId,
                CategoryName = p.Category.Name,
                IsActive = p.IsActive,
                IsFeatured = p.IsFeatured,
                SKU = p.SKU,
                Brand = p.Brand,
                Weight = p.Weight,
                Unit = p.Unit,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt,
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

            var totalPages = (int)Math.Ceiling((double)totalCount / pageSize);

            return new ProductListResponse
            {
                Products = productResponses,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = totalPages
            };
        }

        public async Task<ProductResponse?> GetProductByIdAsync(int id)
        {
            var product = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .Where(p => !p.IsDeleted) // Chỉ lấy products chưa bị xóa mềm
                .FirstOrDefaultAsync(p => p.Id == id);

            if (product == null)
                return null;

            return new ProductResponse
            {
                Id = product.Id,
                Name = product.Name,
                Description = product.Description,
                ImageUrl = product.ImageUrl,
                Price = product.Price,
                SalePrice = product.SalePrice,
                Stock = product.Stock,
                CategoryId = product.CategoryId,
                CategoryName = product.Category.Name,
                IsActive = product.IsActive,
                IsFeatured = product.IsFeatured,
                SKU = product.SKU,
                Brand = product.Brand,
                Weight = product.Weight,
                Unit = product.Unit,
                CreatedAt = product.CreatedAt,
                UpdatedAt = product.UpdatedAt,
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

        public async Task<ProductResponse> CreateProductAsync(CreateProductRequest request)
        {
            // Check if category exists
            var category = await _context.Categories.FindAsync(request.CategoryId);
            if (category == null)
            {
                throw new ArgumentException("Danh mục không tồn tại");
            }

            // Check if SKU is unique
            if (!string.IsNullOrEmpty(request.SKU))
            {
                var existingProduct = await _context.Products
                    .FirstOrDefaultAsync(p => p.SKU == request.SKU);
                if (existingProduct != null)
                {
                    throw new ArgumentException("SKU đã tồn tại");
                }
            }

            var product = new Product
            {
                Name = request.Name,
                Description = request.Description,
                ImageUrl = request.ImageUrl,
                Price = request.Price,
                SalePrice = request.SalePrice,
                Stock = request.Stock,
                CategoryId = request.CategoryId,
                SKU = request.SKU,
                Brand = request.Brand,
                Weight = request.Weight,
                Unit = request.Unit,
                IsActive = true,
                IsFeatured = request.IsFeatured,
                CreatedAt = DateTime.UtcNow
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            // Add product attributes if provided
            if (request.Attributes != null && request.Attributes.Any())
            {
                foreach (var attrDto in request.Attributes)
                {
                    var attribute = new ProductAttribute
                    {
                        ProductId = product.Id,
                        Name = attrDto.Name,
                        Value = attrDto.Value,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.ProductAttributes.Add(attribute);
                }
                await _context.SaveChangesAsync();
            }

            // Add product configurations if provided
            if (request.Configurations != null && request.Configurations.Any())
            {
                foreach (var configDto in request.Configurations)
                {
                    var configuration = new ProductConfiguration
                    {
                        ProductId = product.Id,
                        Name = configDto.Name,
                        Value = configDto.Value,
                        CreatedAt = DateTime.UtcNow
                    };
                    _context.ProductConfigurations.Add(configuration);
                }
                await _context.SaveChangesAsync();
            }

            // Reload product with attributes and configurations
            product = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .FirstOrDefaultAsync(p => p.Id == product.Id);

            return new ProductResponse
            {
                Id = product!.Id,
                Name = product.Name,
                Description = product.Description,
                ImageUrl = product.ImageUrl,
                Price = product.Price,
                SalePrice = product.SalePrice,
                Stock = product.Stock,
                CategoryId = product.CategoryId,
                CategoryName = category.Name,
                IsActive = product.IsActive,
                IsFeatured = product.IsFeatured,
                SKU = product.SKU,
                Brand = product.Brand,
                Weight = product.Weight,
                Unit = product.Unit,
                CreatedAt = product.CreatedAt,
                UpdatedAt = product.UpdatedAt,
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

        public async Task<ProductResponse?> UpdateProductAsync(int id, UpdateProductRequest request)
        {
            var product = await _context.Products
                .Where(p => !p.IsDeleted) // Chỉ update products chưa bị xóa
                .FirstOrDefaultAsync(p => p.Id == id);
            
            if (product == null)
                return null;

            // Check if category exists
            var category = await _context.Categories.FindAsync(request.CategoryId);
            if (category == null)
            {
                throw new ArgumentException("Danh mục không tồn tại");
            }

            // Check if SKU is unique (excluding current product)
            if (!string.IsNullOrEmpty(request.SKU))
            {
                var existingProduct = await _context.Products
                    .FirstOrDefaultAsync(p => p.SKU == request.SKU && p.Id != id);
                if (existingProduct != null)
                {
                    throw new ArgumentException("SKU đã tồn tại");
                }
            }

            // Delete old image if image URL changed
            var oldImageUrl = product.ImageUrl;
            if (!string.IsNullOrEmpty(oldImageUrl) && oldImageUrl != request.ImageUrl)
            {
                ImageFileHelper.DeleteImageFile(oldImageUrl, _environment);
            }

            product.Name = request.Name;
            product.Description = request.Description;
            product.ImageUrl = request.ImageUrl;
            product.Price = request.Price;
            product.SalePrice = request.SalePrice;
            product.Stock = request.Stock;
            product.CategoryId = request.CategoryId;
            product.SKU = request.SKU;
            product.Brand = request.Brand;
            product.Weight = request.Weight;
            product.Unit = request.Unit;
            product.IsActive = request.IsActive;
            product.IsFeatured = request.IsFeatured;
            product.UpdatedAt = DateTime.UtcNow;

            // Update product attributes only if provided
            if (request.Attributes != null)
            {
                // Remove existing attributes
                var existingAttributes = await _context.ProductAttributes
                    .Where(a => a.ProductId == id)
                    .ToListAsync();
                _context.ProductAttributes.RemoveRange(existingAttributes);

                // Add new attributes if provided
                if (request.Attributes.Any())
                {
                    foreach (var attrDto in request.Attributes)
                    {
                        var attribute = new ProductAttribute
                        {
                            ProductId = id,
                            Name = attrDto.Name,
                            Value = attrDto.Value,
                            CreatedAt = DateTime.UtcNow
                        };
                        _context.ProductAttributes.Add(attribute);
                    }
                }
            }

            // Update product configurations only if provided
            if (request.Configurations != null)
            {
                // Remove existing configurations
                var existingConfigurations = await _context.ProductConfigurations
                    .Where(c => c.ProductId == id)
                    .ToListAsync();
                _context.ProductConfigurations.RemoveRange(existingConfigurations);

                // Add new configurations if provided
                if (request.Configurations.Any())
                {
                    foreach (var configDto in request.Configurations)
                    {
                        var configuration = new ProductConfiguration
                        {
                            ProductId = id,
                            Name = configDto.Name,
                            Value = configDto.Value,
                            CreatedAt = DateTime.UtcNow
                        };
                        _context.ProductConfigurations.Add(configuration);
                    }
                }
            }

            await _context.SaveChangesAsync();

            // Reload product with attributes and configurations
            product = await _context.Products
                .Include(p => p.Category)
                .Include(p => p.Attributes)
                .Include(p => p.Configurations)
                .FirstOrDefaultAsync(p => p.Id == id);

            return new ProductResponse
            {
                Id = product!.Id,
                Name = product.Name,
                Description = product.Description,
                ImageUrl = product.ImageUrl,
                Price = product.Price,
                SalePrice = product.SalePrice,
                Stock = product.Stock,
                CategoryId = product.CategoryId,
                CategoryName = category.Name,
                IsActive = product.IsActive,
                IsFeatured = product.IsFeatured,
                SKU = product.SKU,
                Brand = product.Brand,
                Weight = product.Weight,
                Unit = product.Unit,
                CreatedAt = product.CreatedAt,
                UpdatedAt = product.UpdatedAt,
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

        public async Task<bool> DeleteProductAsync(int id)
        {
            var product = await _context.Products
                .Include(p => p.OrderItems)
                .FirstOrDefaultAsync(p => p.Id == id);
            
            if (product == null)
                return false;

            // Check if product has orders
            bool hasOrders = product.OrderItems != null && product.OrderItems.Any();

            if (hasOrders)
            {
                // Soft delete: Đánh dấu xóa mềm nếu có order
                product.IsDeleted = true;
                product.DeletedAt = DateTime.UtcNow;
                product.UpdatedAt = DateTime.UtcNow;
                
                // Set IsActive = false để không hiển thị trong shop
                product.IsActive = false;
                
                await _context.SaveChangesAsync();
                return true;
            }
            else
            {
                // Hard delete: Xóa cứng nếu không có order
                // Delete image file before removing product
                if (!string.IsNullOrEmpty(product.ImageUrl))
                {
                    ImageFileHelper.DeleteImageFile(product.ImageUrl, _environment);
                }

                _context.Products.Remove(product);
                await _context.SaveChangesAsync();
                return true;
            }
        }

        public async Task<bool> ToggleProductStatusAsync(int id)
        {
            var product = await _context.Products
                .Where(p => !p.IsDeleted) // Chỉ toggle status cho products chưa bị xóa
                .FirstOrDefaultAsync(p => p.Id == id);
            
            if (product == null)
                return false;

            product.IsActive = !product.IsActive;
            product.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
