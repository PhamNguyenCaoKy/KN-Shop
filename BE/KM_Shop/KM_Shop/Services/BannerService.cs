using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class BannerService : IBannerService
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public BannerService(ApplicationDbContext context, IWebHostEnvironment environment)
        {
            _context = context;
            _environment = environment;
        }

        private void DeleteImageFile(string? imageUrl)
        {
            if (string.IsNullOrEmpty(imageUrl))
                return;

            try
            {
                string fileName;
                string[] pathParts;

                // Handle both absolute and relative URLs
                if (Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri))
                {
                    // Absolute URL: http://18.138.252.254:5000/uploads/images/filename.jpg
                    pathParts = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
                }
                else if (imageUrl.StartsWith("/"))
                {
                    // Relative URL starting with /: /uploads/images/filename.jpg
                    pathParts = imageUrl.Split('/', StringSplitOptions.RemoveEmptyEntries);
                }
                else
                {
                    // Just filename: filename.jpg (shouldn't happen, but handle it)
                    fileName = imageUrl;
                    var wwwrootPath = Path.Combine(_environment.ContentRootPath, "wwwroot");
                    var filePath = Path.Combine(wwwrootPath, "uploads", "images", fileName);
                    if (System.IO.File.Exists(filePath))
                    {
                        System.IO.File.Delete(filePath);
                    }
                    return;
                }

                // Extract filename from path parts
                if (pathParts.Length >= 3 && pathParts[0] == "uploads" && pathParts[1] == "images")
                {
                    fileName = pathParts[2];
                    var wwwrootPath = Path.Combine(_environment.ContentRootPath, "wwwroot");
                    var filePath = Path.Combine(wwwrootPath, "uploads", "images", fileName);

                    if (System.IO.File.Exists(filePath))
                    {
                        System.IO.File.Delete(filePath);
                    }
                }
            }
            catch
            {
                // Silently fail if file deletion fails
            }
        }

        public async Task<List<BannerResponse>> GetBannersAsync(string? bannerType = null, int? categoryId = null, bool? isActive = null)
        {
            var query = _context.Banners
                .Include(b => b.Category)
                .AsQueryable();

            if (!string.IsNullOrEmpty(bannerType))
            {
                query = query.Where(b => b.BannerType == bannerType);
            }

            if (categoryId.HasValue)
            {
                query = query.Where(b => b.CategoryId == categoryId.Value);
            }

            if (isActive.HasValue)
            {
                query = query.Where(b => b.IsActive == isActive.Value);
            }

            var banners = await query
                .OrderBy(b => b.SortOrder)
                .ThenBy(b => b.CreatedAt)
                .ToListAsync();

            return banners.Select(b => new BannerResponse
            {
                Id = b.Id,
                Title = b.Title,
                Description = b.Description,
                ImageUrl = b.ImageUrl,
                BannerType = b.BannerType,
                CategoryId = b.CategoryId,
                CategoryName = b.Category?.Name,
                LinkUrl = b.LinkUrl,
                BackgroundColor = b.BackgroundColor,
                TextColor = b.TextColor,
                IsActive = b.IsActive,
                SortOrder = b.SortOrder,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            }).ToList();
        }

        public async Task<BannerResponse?> GetBannerByIdAsync(int id)
        {
            var banner = await _context.Banners
                .Include(b => b.Category)
                .FirstOrDefaultAsync(b => b.Id == id);
            
            if (banner == null)
                return null;

            return new BannerResponse
            {
                Id = banner.Id,
                Title = banner.Title,
                Description = banner.Description,
                ImageUrl = banner.ImageUrl,
                BannerType = banner.BannerType,
                CategoryId = banner.CategoryId,
                CategoryName = banner.Category?.Name,
                LinkUrl = banner.LinkUrl,
                BackgroundColor = banner.BackgroundColor,
                TextColor = banner.TextColor,
                IsActive = banner.IsActive,
                SortOrder = banner.SortOrder,
                CreatedAt = banner.CreatedAt,
                UpdatedAt = banner.UpdatedAt
            };
        }

        public async Task<BannerResponse> CreateBannerAsync(CreateBannerRequest request)
        {
            var banner = new Banner
            {
                Title = request.BannerType == "Home" ? "Banner Home" : "Banner Category",
                Description = null,
                ImageUrl = request.ImageUrl,
                BannerType = request.BannerType,
                CategoryId = request.CategoryId,
                LinkUrl = request.LinkUrl,
                BackgroundColor = null,
                TextColor = null,
                IsActive = request.IsActive,
                SortOrder = request.SortOrder,
                CreatedAt = DateTime.UtcNow
            };

            _context.Banners.Add(banner);
            await _context.SaveChangesAsync();

            var category = banner.CategoryId.HasValue 
                ? await _context.Categories.FindAsync(banner.CategoryId.Value)
                : null;

            return new BannerResponse
            {
                Id = banner.Id,
                Title = banner.Title,
                Description = banner.Description,
                ImageUrl = banner.ImageUrl,
                BannerType = banner.BannerType,
                CategoryId = banner.CategoryId,
                CategoryName = category?.Name,
                LinkUrl = banner.LinkUrl,
                BackgroundColor = banner.BackgroundColor,
                TextColor = banner.TextColor,
                IsActive = banner.IsActive,
                SortOrder = banner.SortOrder,
                CreatedAt = banner.CreatedAt,
                UpdatedAt = banner.UpdatedAt
            };
        }

        public async Task<BannerResponse> UpdateBannerAsync(int id, UpdateBannerRequest request)
        {
            var banner = await _context.Banners
                .Include(b => b.Category)
                .FirstOrDefaultAsync(b => b.Id == id);
            
            if (banner == null)
                throw new ArgumentException("Banner not found");

            // Delete old image if image URL changed
            var oldImageUrl = banner.ImageUrl;
            if (!string.IsNullOrEmpty(oldImageUrl) && oldImageUrl != request.ImageUrl)
            {
                DeleteImageFile(oldImageUrl);
            }

            banner.Title = request.BannerType == "Home" ? "Banner Home" : "Banner Category";
            banner.Description = null;
            banner.ImageUrl = request.ImageUrl;
            banner.BannerType = request.BannerType;
            banner.CategoryId = request.CategoryId;
            banner.LinkUrl = request.LinkUrl;
            banner.BackgroundColor = null;
            banner.TextColor = null;
            banner.IsActive = request.IsActive;
            banner.SortOrder = request.SortOrder;
            banner.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new BannerResponse
            {
                Id = banner.Id,
                Title = banner.Title,
                Description = banner.Description,
                ImageUrl = banner.ImageUrl,
                BannerType = banner.BannerType,
                CategoryId = banner.CategoryId,
                CategoryName = banner.Category?.Name,
                LinkUrl = banner.LinkUrl,
                BackgroundColor = banner.BackgroundColor,
                TextColor = banner.TextColor,
                IsActive = banner.IsActive,
                SortOrder = banner.SortOrder,
                CreatedAt = banner.CreatedAt,
                UpdatedAt = banner.UpdatedAt
            };
        }

        public async Task<bool> DeleteBannerAsync(int id)
        {
            var banner = await _context.Banners.FindAsync(id);
            if (banner == null)
                return false;

            // Delete image file before removing banner
            if (!string.IsNullOrEmpty(banner.ImageUrl))
            {
                DeleteImageFile(banner.ImageUrl);
            }

            _context.Banners.Remove(banner);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ToggleBannerStatusAsync(int id)
        {
            var banner = await _context.Banners.FindAsync(id);
            if (banner == null)
                return false;

            banner.IsActive = !banner.IsActive;
            banner.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<BannerResponse?> GetActiveBannerByTypeAsync(string bannerType, int? categoryId = null)
        {
            var query = _context.Banners
                .Include(b => b.Category)
                .Where(b => b.BannerType == bannerType && b.IsActive);

            if (categoryId.HasValue)
            {
                query = query.Where(b => b.CategoryId == categoryId.Value);
            }
            else
            {
                query = query.Where(b => b.CategoryId == null);
            }

            var banner = await query
                .OrderBy(b => b.SortOrder)
                .ThenBy(b => b.CreatedAt)
                .FirstOrDefaultAsync();

            if (banner == null)
                return null;

            return new BannerResponse
            {
                Id = banner.Id,
                Title = banner.Title,
                Description = banner.Description,
                ImageUrl = banner.ImageUrl,
                BannerType = banner.BannerType,
                CategoryId = banner.CategoryId,
                CategoryName = banner.Category?.Name,
                LinkUrl = banner.LinkUrl,
                BackgroundColor = banner.BackgroundColor,
                TextColor = banner.TextColor,
                IsActive = banner.IsActive,
                SortOrder = banner.SortOrder,
                CreatedAt = banner.CreatedAt,
                UpdatedAt = banner.UpdatedAt
            };
        }

        public async Task<List<BannerResponse>> GetActiveBannersByTypeAsync(string bannerType, int? categoryId = null)
        {
            var query = _context.Banners
                .Include(b => b.Category)
                .Where(b => b.BannerType == bannerType && b.IsActive);

            if (categoryId.HasValue)
            {
                query = query.Where(b => b.CategoryId == categoryId.Value);
            }
            else
            {
                query = query.Where(b => b.CategoryId == null);
            }

            var banners = await query
                .OrderBy(b => b.SortOrder)
                .ThenBy(b => b.CreatedAt)
                .ToListAsync();

            return banners.Select(b => new BannerResponse
            {
                Id = b.Id,
                Title = b.Title,
                Description = b.Description,
                ImageUrl = b.ImageUrl,
                BannerType = b.BannerType,
                CategoryId = b.CategoryId,
                CategoryName = b.Category?.Name,
                LinkUrl = b.LinkUrl,
                BackgroundColor = b.BackgroundColor,
                TextColor = b.TextColor,
                IsActive = b.IsActive,
                SortOrder = b.SortOrder,
                CreatedAt = b.CreatedAt,
                UpdatedAt = b.UpdatedAt
            }).ToList();
        }
    }
}

