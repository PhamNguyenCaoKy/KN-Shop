using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KM_Shop.Models
{
    public class Banner
    {
        [Key]
        public int Id { get; set; }

        [MaxLength(200)]
        public string? Title { get; set; }

        [MaxLength(500)]
        public string? Description { get; set; }

        [MaxLength(500)]
        public string? ImageUrl { get; set; }

        [Required]
        [MaxLength(50)]
        public string BannerType { get; set; } = "Home"; // "Home" or "Category"

        public int? CategoryId { get; set; }

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        [MaxLength(50)]
        public string? BackgroundColor { get; set; }

        [MaxLength(50)]
        public string? TextColor { get; set; }

        public bool IsActive { get; set; } = true;

        public int SortOrder { get; set; } = 0;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        // Navigation properties
        [ForeignKey("CategoryId")]
        public virtual Category? Category { get; set; }
    }
}

