using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class PopupNotificationService : IPopupNotificationService
    {
        private readonly ApplicationDbContext _context;
        private readonly IWebHostEnvironment _environment;

        public PopupNotificationService(ApplicationDbContext context, IWebHostEnvironment environment)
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

        public async Task<List<PopupNotificationResponse>> GetPopupNotificationsAsync(bool? isActive = null)
        {
            var query = _context.PopupNotifications.AsQueryable();

            if (isActive.HasValue)
            {
                query = query.Where(p => p.IsActive == isActive.Value);
            }

            var popups = await query
                .OrderBy(p => p.CreatedAt)
                .ToListAsync();

            return popups.Select(p => new PopupNotificationResponse
            {
                Id = p.Id,
                ImageUrl = p.ImageUrl,
                LinkUrl = p.LinkUrl,
                IsActive = p.IsActive,
                CreatedAt = p.CreatedAt,
                UpdatedAt = p.UpdatedAt
            }).ToList();
        }

        public async Task<PopupNotificationResponse?> GetPopupNotificationByIdAsync(int id)
        {
            var popup = await _context.PopupNotifications.FindAsync(id);
            
            if (popup == null)
                return null;

            return new PopupNotificationResponse
            {
                Id = popup.Id,
                ImageUrl = popup.ImageUrl,
                LinkUrl = popup.LinkUrl,
                IsActive = popup.IsActive,
                CreatedAt = popup.CreatedAt,
                UpdatedAt = popup.UpdatedAt
            };
        }

        public async Task<PopupNotificationResponse> CreatePopupNotificationAsync(CreatePopupNotificationRequest request)
        {
            // If new popup is active, deactivate all other popups (only 1 popup can be active at a time)
            if (request.IsActive)
            {
                var activePopups = await _context.PopupNotifications
                    .Where(p => p.IsActive)
                    .ToListAsync();

                foreach (var activePopup in activePopups)
                {
                    activePopup.IsActive = false;
                    activePopup.UpdatedAt = DateTime.UtcNow;
                }
            }

            var popup = new PopupNotification
            {
                ImageUrl = request.ImageUrl,
                LinkUrl = request.LinkUrl,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow
            };

            _context.PopupNotifications.Add(popup);
            await _context.SaveChangesAsync();

            return new PopupNotificationResponse
            {
                Id = popup.Id,
                ImageUrl = popup.ImageUrl,
                LinkUrl = popup.LinkUrl,
                IsActive = popup.IsActive,
                CreatedAt = popup.CreatedAt,
                UpdatedAt = popup.UpdatedAt
            };
        }

        public async Task<PopupNotificationResponse> UpdatePopupNotificationAsync(int id, UpdatePopupNotificationRequest request)
        {
            var popup = await _context.PopupNotifications.FindAsync(id);
            
            if (popup == null)
                throw new ArgumentException("Popup notification not found");

            // If this popup is being set to active, deactivate all other popups (only 1 popup can be active at a time)
            if (request.IsActive && !popup.IsActive)
            {
                var activePopups = await _context.PopupNotifications
                    .Where(p => p.IsActive && p.Id != id)
                    .ToListAsync();

                foreach (var activePopup in activePopups)
                {
                    activePopup.IsActive = false;
                    activePopup.UpdatedAt = DateTime.UtcNow;
                }
            }

            // Delete old image if image URL changed
            var oldImageUrl = popup.ImageUrl;
            if (!string.IsNullOrEmpty(oldImageUrl) && oldImageUrl != request.ImageUrl)
            {
                DeleteImageFile(oldImageUrl);
            }

            popup.ImageUrl = request.ImageUrl;
            popup.LinkUrl = request.LinkUrl;
            popup.IsActive = request.IsActive;
            popup.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new PopupNotificationResponse
            {
                Id = popup.Id,
                ImageUrl = popup.ImageUrl,
                LinkUrl = popup.LinkUrl,
                IsActive = popup.IsActive,
                CreatedAt = popup.CreatedAt,
                UpdatedAt = popup.UpdatedAt
            };
        }

        public async Task<bool> DeletePopupNotificationAsync(int id)
        {
            var popup = await _context.PopupNotifications.FindAsync(id);
            if (popup == null)
                return false;

            // Delete image file before removing popup
            if (!string.IsNullOrEmpty(popup.ImageUrl))
            {
                DeleteImageFile(popup.ImageUrl);
            }

            _context.PopupNotifications.Remove(popup);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> TogglePopupNotificationStatusAsync(int id)
        {
            var popup = await _context.PopupNotifications.FindAsync(id);
            if (popup == null)
                return false;

            // If activating this popup, deactivate all other popups (only 1 popup can be active at a time)
            if (!popup.IsActive)
            {
                var activePopups = await _context.PopupNotifications
                    .Where(p => p.IsActive && p.Id != id)
                    .ToListAsync();

                foreach (var activePopup in activePopups)
                {
                    activePopup.IsActive = false;
                    activePopup.UpdatedAt = DateTime.UtcNow;
                }
            }

            popup.IsActive = !popup.IsActive;
            popup.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<PopupNotificationResponse?> GetActivePopupNotificationAsync()
        {
            var popup = await _context.PopupNotifications
                .Where(p => p.IsActive)
                .OrderBy(p => p.CreatedAt)
                .FirstOrDefaultAsync();

            if (popup == null)
                return null;

            return new PopupNotificationResponse
            {
                Id = popup.Id,
                ImageUrl = popup.ImageUrl,
                LinkUrl = popup.LinkUrl,
                IsActive = popup.IsActive,
                CreatedAt = popup.CreatedAt,
                UpdatedAt = popup.UpdatedAt
            };
        }
    }
}

