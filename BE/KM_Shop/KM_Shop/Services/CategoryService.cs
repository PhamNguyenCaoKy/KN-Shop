using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;
using KM_Shop.Helpers;

namespace KM_Shop.Services
{
    public class CategoryService : ICategoryService
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public CategoryService(ApplicationDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        public async Task<List<CategoryResponse>> GetAllCategoriesAsync()
        {
            var categories = await _context.Categories
                .Include(c => c.Parent)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .Select(c => new CategoryResponse
                {
                    Id = c.Id,
                    Name = c.Name,
                    Description = c.Description,
                    ImageUrl = c.ImageUrl,
                    ParentId = c.ParentId,
                    ParentName = c.Parent != null ? c.Parent.Name : null,
                    IsActive = c.IsActive,
                    IsElectronics = c.IsElectronics,
                    SortOrder = c.SortOrder,
                    CreatedAt = c.CreatedAt,
                    UpdatedAt = c.UpdatedAt
                })
                .ToListAsync();

            return categories;
        }

        public async Task<CategoryTreeResponse> GetCategoryTreeAsync()
        {
            var allCategories = await _context.Categories
                .Include(c => c.Parent)
                .OrderBy(c => c.SortOrder)
                .ThenBy(c => c.Name)
                .ToListAsync();

            var categoryDict = allCategories.ToDictionary(c => c.Id, c => new CategoryResponse
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                ImageUrl = c.ImageUrl,
                ParentId = c.ParentId,
                ParentName = c.Parent?.Name,
                IsActive = c.IsActive,
                IsElectronics = c.IsElectronics,
                SortOrder = c.SortOrder,
                CreatedAt = c.CreatedAt,
                UpdatedAt = c.UpdatedAt,
                Children = new List<CategoryResponse>()
            });

            var rootCategories = new List<CategoryResponse>();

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

            return new CategoryTreeResponse
            {
                Categories = rootCategories
            };
        }

        public async Task<CategoryResponse?> GetCategoryByIdAsync(int id)
        {
            var category = await _context.Categories
                .Include(c => c.Parent)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (category == null)
                return null;

            return new CategoryResponse
            {
                Id = category.Id,
                Name = category.Name,
                Description = category.Description,
                ImageUrl = category.ImageUrl,
                ParentId = category.ParentId,
                ParentName = category.Parent?.Name,
                IsActive = category.IsActive,
                IsElectronics = category.IsElectronics,
                SortOrder = category.SortOrder,
                CreatedAt = category.CreatedAt,
                UpdatedAt = category.UpdatedAt
            };
        }

        public async Task<CategoryResponse> CreateCategoryAsync(CreateCategoryRequest request)
        {
            // Check if parent category exists
            if (request.ParentId.HasValue)
            {
                var parentCategory = await _context.Categories.FindAsync(request.ParentId.Value);
                if (parentCategory == null)
                {
                    throw new ArgumentException("Danh mục cha không tồn tại");
                }
            }

            var category = new Category
            {
                Name = request.Name,
                Description = request.Description,
                ImageUrl = request.ImageUrl,
                ParentId = request.ParentId,
                IsActive = true,
                IsElectronics = request.IsElectronics,
                SortOrder = request.SortOrder,
                CreatedAt = DateTime.UtcNow
            };

            _context.Categories.Add(category);
            await _context.SaveChangesAsync();

            return new CategoryResponse
            {
                Id = category.Id,
                Name = category.Name,
                Description = category.Description,
                ImageUrl = category.ImageUrl,
                ParentId = category.ParentId,
                ParentName = null, // Will be loaded separately if needed
                IsActive = category.IsActive,
                IsElectronics = category.IsElectronics,
                SortOrder = category.SortOrder,
                CreatedAt = category.CreatedAt,
                UpdatedAt = category.UpdatedAt
            };
        }

        public async Task<CategoryResponse?> UpdateCategoryAsync(int id, UpdateCategoryRequest request)
        {
            var category = await _context.Categories.FindAsync(id);
            if (category == null)
                return null;

            // Check if parent category exists
            if (request.ParentId.HasValue)
            {
                var parentCategory = await _context.Categories.FindAsync(request.ParentId.Value);
                if (parentCategory == null)
                {
                    throw new ArgumentException("Danh mục cha không tồn tại");
                }

                // Prevent circular reference
                if (request.ParentId.Value == id)
                {
                    throw new ArgumentException("Không thể chọn chính nó làm danh mục cha");
                }
            }

            // Delete old image if image URL changed
            var oldImageUrl = category.ImageUrl;
            if (!string.IsNullOrEmpty(oldImageUrl) && oldImageUrl != request.ImageUrl)
            {
                ImageFileHelper.DeleteImageFile(oldImageUrl, _environment);
            }

            category.Name = request.Name;
            category.Description = request.Description;
            category.ImageUrl = request.ImageUrl;
            category.ParentId = request.ParentId;
            category.IsActive = request.IsActive;
            category.IsElectronics = request.IsElectronics;
            category.SortOrder = request.SortOrder;
            category.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new CategoryResponse
            {
                Id = category.Id,
                Name = category.Name,
                Description = category.Description,
                ImageUrl = category.ImageUrl,
                ParentId = category.ParentId,
                ParentName = null, // Will be loaded separately if needed
                IsActive = category.IsActive,
                IsElectronics = category.IsElectronics,
                SortOrder = category.SortOrder,
                CreatedAt = category.CreatedAt,
                UpdatedAt = category.UpdatedAt
            };
        }

        public async Task<bool> DeleteCategoryAsync(int id)
        {
            var category = await _context.Categories
                .Include(c => c.Children)
                .Include(c => c.Products)
                .FirstOrDefaultAsync(c => c.Id == id);

            if (category == null)
                return false;

            // Check if category has children
            if (category.Children.Any())
            {
                throw new InvalidOperationException("Không thể xóa danh mục có danh mục con");
            }

            // Check if category has products
            if (category.Products.Any())
            {
                throw new InvalidOperationException("Không thể xóa danh mục có sản phẩm");
            }

            // Delete image file before removing category
            if (!string.IsNullOrEmpty(category.ImageUrl))
            {
                ImageFileHelper.DeleteImageFile(category.ImageUrl, _environment);
            }

            _context.Categories.Remove(category);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ToggleCategoryStatusAsync(int id)
        {
            var category = await _context.Categories.FindAsync(id);
            if (category == null)
                return false;

            category.IsActive = !category.IsActive;
            category.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
