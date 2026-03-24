using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class CreateCategoryRequest
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Description { get; set; }

        [MaxLength(200)]
        public string? ImageUrl { get; set; }

        public int? ParentId { get; set; }

        public bool IsElectronics { get; set; } = false;

        public int SortOrder { get; set; } = 0;
    }

    public class UpdateCategoryRequest
    {
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Description { get; set; }

        [MaxLength(200)]
        public string? ImageUrl { get; set; }

        public int? ParentId { get; set; }

        public bool IsActive { get; set; } = true;

        public bool IsElectronics { get; set; } = false;

        public int SortOrder { get; set; } = 0;
    }

    public class CategoryResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public int? ParentId { get; set; }
        public string? ParentName { get; set; }
        public bool IsActive { get; set; }
        public bool IsElectronics { get; set; }
        public int SortOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public List<CategoryResponse> Children { get; set; } = new List<CategoryResponse>();
    }

    public class CategoryTreeResponse
    {
        public List<CategoryResponse> Categories { get; set; } = new List<CategoryResponse>();
    }
}
