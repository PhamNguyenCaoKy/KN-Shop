using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KM_Shop.Models
{
    public class ProductConfiguration
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int ProductId { get; set; }

        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty; // CPU, RAM, Ổ cứng, Màn hình, Pin, etc.

        [Required]
        [MaxLength(500)]
        public string Value { get; set; } = string.Empty; // Snapdragon 8 Gen 2, 8GB, 256GB, etc.

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        // Navigation properties
        [ForeignKey("ProductId")]
        public virtual Product Product { get; set; } = null!;
    }
}

