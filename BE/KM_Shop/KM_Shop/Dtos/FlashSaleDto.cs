using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    // Request DTOs for FlashSale
    public class CreateFlashSaleRequest
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Description { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }
    }

    public class UpdateFlashSaleRequest
    {
        [Required]
        [MaxLength(200)]
        public string Name { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Description { get; set; }

        [Required]
        public DateTime StartTime { get; set; }

        [Required]
        public DateTime EndTime { get; set; }

        public bool IsActive { get; set; } = true;
    }

    public class AddProductToFlashSaleRequest
    {
        [Required]
        public int ProductId { get; set; }

        [Required]
        [Range(1, 100, ErrorMessage = "Discount percentage must be between 1 and 100")]
        public int DiscountPercentage { get; set; }

        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be greater than 0")]
        public int Quantity { get; set; }
    }

    public class UpdateFlashSaleProductRequest
    {
        [Required]
        [Range(1, 100, ErrorMessage = "Discount percentage must be between 1 and 100")]
        public int DiscountPercentage { get; set; }

        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be greater than 0")]
        public int Quantity { get; set; }
    }

    // Response DTOs
    public class FlashSaleResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public bool IsActive { get; set; }
        public bool IsOngoing { get; set; }
        public int TotalProducts { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class FlashSaleDetailResponse
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public bool IsActive { get; set; }
        public bool IsOngoing { get; set; }
        public int TotalProducts { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public List<FlashSaleProductResponse> Products { get; set; } = new List<FlashSaleProductResponse>();
    }

    public class FlashSaleProductResponse
    {
        public int Id { get; set; }
        public int FlashSaleId { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? ProductImage { get; set; }
        public decimal OriginalPrice { get; set; }
        public decimal SalePrice { get; set; }
        public int DiscountPercentage { get; set; }
        public int Quantity { get; set; }
        public int SoldQuantity { get; set; }
        public int RemainingQuantity { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class FlashSaleListResponse
    {
        public List<FlashSaleResponse> FlashSales { get; set; } = new List<FlashSaleResponse>();
        public int TotalCount { get; set; }
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int TotalPages { get; set; }
    }

    public class UserFlashSaleProductResponse
    {
        public int Id { get; set; }
        public int FlashSaleId { get; set; }
        public string FlashSaleName { get; set; } = string.Empty;
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? ProductDescription { get; set; }
        public string? ProductImage { get; set; }
        public decimal OriginalPrice { get; set; }
        public decimal SalePrice { get; set; }
        public int DiscountPercentage { get; set; }
        public int AvailableQuantity { get; set; }
        public DateTime FlashSaleEndTime { get; set; }
        public bool IsEnded { get; set; }
        public TimeSpan? TimeRemaining { get; set; }
    }
}


