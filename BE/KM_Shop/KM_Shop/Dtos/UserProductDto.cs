using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class UserProductResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public decimal Price { get; set; }
        public decimal? SalePrice { get; set; }
        public decimal? DiscountPercentage { get; set; }
        public int Stock { get; set; }
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public bool IsFeatured { get; set; }
        public string? SKU { get; set; }
        public string? Brand { get; set; }
        public double? Weight { get; set; }
        public string? Unit { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<ProductAttributeDto>? Attributes { get; set; }
        public List<ProductConfigurationDto>? Configurations { get; set; }
    }

    public class UserProductListResponse
    {
        public List<UserProductResponse> Products { get; set; } = new List<UserProductResponse>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class UserCategoryResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public int? ParentId { get; set; }
        public string? ParentName { get; set; }
        public bool IsElectronics { get; set; }
        public int SortOrder { get; set; }
        public List<UserCategoryResponse> Children { get; set; } = new List<UserCategoryResponse>();
    }

    public class UserCategoryTreeResponse
    {
        public List<UserCategoryResponse> Categories { get; set; } = new List<UserCategoryResponse>();
    }

    public class ProductSearchRequest
    {
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 12;
        public string? Search { get; set; }
        public int? CategoryId { get; set; }
        public string? Brand { get; set; }
        public decimal? MinPrice { get; set; }
        public decimal? MaxPrice { get; set; }
        public bool? IsFeatured { get; set; }
        public string? SortBy { get; set; } // "name", "price", "createdAt", "featured"
        public string? SortOrder { get; set; } // "asc", "desc"
    }
}

