using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class ProductAttributeDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty; // Size, Color, RAM, Storage, etc.
        public string Value { get; set; } = string.Empty; // S, M, L; Red, Blue; 8GB, 16GB; etc.
    }

    public class CreateProductAttributeRequest
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string Value { get; set; } = string.Empty;
    }

    public class UpdateProductAttributeRequest
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [MaxLength(500)]
        public string Value { get; set; } = string.Empty;
    }
}

