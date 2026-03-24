using Microsoft.AspNetCore.Hosting;

namespace KM_Shop.Helpers
{
    public static class ImageFileHelper
    {
        /// <summary>
        /// Delete image file from wwwroot/uploads/images folder
        /// </summary>
        /// <param name="imageUrl">Image URL (can be absolute, relative, or just filename)</param>
        /// <param name="environment">WebHostEnvironment to get wwwroot path</param>
        public static void DeleteImageFile(string? imageUrl, IWebHostEnvironment environment)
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
                    var wwwrootPath = Path.Combine(environment.ContentRootPath, "wwwroot");
                    var filePath = Path.Combine(wwwrootPath, "uploads", "images", fileName);
                    if (System.IO.File.Exists(filePath))
                    {
                        System.IO.File.Delete(filePath);
                        Console.WriteLine($"[ImageFileHelper] Deleted image file: {filePath}");
                    }
                    return;
                }

                // Extract filename from path parts
                if (pathParts.Length >= 3 && pathParts[0] == "uploads" && pathParts[1] == "images")
                {
                    fileName = pathParts[2];
                    var wwwrootPath = Path.Combine(environment.ContentRootPath, "wwwroot");
                    var filePath = Path.Combine(wwwrootPath, "uploads", "images", fileName);

                    if (System.IO.File.Exists(filePath))
                    {
                        System.IO.File.Delete(filePath);
                        Console.WriteLine($"[ImageFileHelper] Deleted image file: {filePath}");
                    }
                    else
                    {
                        Console.WriteLine($"[ImageFileHelper] Image file not found: {filePath}");
                    }
                }
            }
            catch (Exception ex)
            {
                // Log error but don't throw - file deletion failure shouldn't break the operation
                Console.WriteLine($"[ImageFileHelper] Error deleting image file: {ex.Message}");
            }
        }
    }
}

