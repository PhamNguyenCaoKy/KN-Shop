using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class CreateBannerRequest
    {
        [MaxLength(500)]
        public string? ImageUrl { get; set; }

        [Required]
        [MaxLength(50)]
        public string BannerType { get; set; } = "Home"; // "Home" or "Category"

        public int? CategoryId { get; set; }

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        public bool IsActive { get; set; } = true;

        public int SortOrder { get; set; } = 0;
    }

    public class UpdateBannerRequest
    {
        [MaxLength(500)]
        public string? ImageUrl { get; set; }

        [Required]
        [MaxLength(50)]
        public string BannerType { get; set; } = "Home";

        public int? CategoryId { get; set; }

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        public bool IsActive { get; set; } = true;

        public int SortOrder { get; set; } = 0;
    }

    public class BannerResponse
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public string BannerType { get; set; } = "Home";
        public int? CategoryId { get; set; }
        public string? CategoryName { get; set; }
        public string? LinkUrl { get; set; }
        public string? BackgroundColor { get; set; }
        public string? TextColor { get; set; }
        public bool IsActive { get; set; }
        public int SortOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}

