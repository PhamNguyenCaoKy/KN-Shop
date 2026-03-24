using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Hosting;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/upload")]
    public class UploadController : ControllerBase
    {
        private readonly IWebHostEnvironment _environment;
        private const long MaxFileSize = 5 * 1024 * 1024; // 5MB
        private readonly string[] AllowedExtensions = { ".jpg", ".jpeg", ".png", ".gif", ".webp" };

        public UploadController(IWebHostEnvironment environment)
        {
            _environment = environment;
        }

        /// <summary>
        /// Upload image file
        /// </summary>
        [HttpPost("image")]
        public async Task<ActionResult<object>> UploadImage(IFormFile file)
        {
            try
            {
                if (file == null || file.Length == 0)
                {
                    return BadRequest(new { message = "Không có file được upload" });
                }

                if (file.Length > MaxFileSize)
                {
                    return BadRequest(new { message = "File quá lớn. Kích thước tối đa là 5MB" });
                }

                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                
                // If no extension, try to detect from content type
                if (string.IsNullOrEmpty(extension))
                {
                    var contentType = file.ContentType.ToLower();
                    extension = contentType switch
                    {
                        "image/jpeg" => ".jpg",
                        "image/jpg" => ".jpg",
                        "image/png" => ".png",
                        "image/gif" => ".gif",
                        "image/webp" => ".webp",
                        _ => ".jpg" // Default to jpg
                    };
                }
                
                if (!AllowedExtensions.Contains(extension))
                {
                    return BadRequest(new { message = "Định dạng file không được hỗ trợ. Chỉ chấp nhận: jpg, jpeg, png, gif, webp" });
                }

                // Create wwwroot/uploads/images directory if it doesn't exist
                var wwwrootPath = Path.Combine(_environment.ContentRootPath, "wwwroot");
                if (!Directory.Exists(wwwrootPath))
                {
                    Directory.CreateDirectory(wwwrootPath);
                }

                var uploadsFolder = Path.Combine(wwwrootPath, "uploads", "images");
                if (!Directory.Exists(uploadsFolder))
                {
                    Directory.CreateDirectory(uploadsFolder);
                }

                // Generate unique filename with extension
                var uniqueFileName = $"{Guid.NewGuid()}{extension}";
                var filePath = Path.Combine(uploadsFolder, uniqueFileName);

                // Save file
                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                // Verify file was saved
                if (!System.IO.File.Exists(filePath))
                {
                    return StatusCode(500, new { message = "Không thể lưu file" });
                }

                // Return URL - use full URL for frontend
                var baseUrl = $"{Request.Scheme}://{Request.Host}";
                var imageUrl = $"{baseUrl}/uploads/images/{uniqueFileName}";
                return Ok(new { url = imageUrl, message = "Upload thành công" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi khi upload file: {ex.Message}" });
            }
        }
    }
}

