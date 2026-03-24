using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class WishlistItemResponse
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? ProductImageUrl { get; set; }
        public decimal ProductPrice { get; set; }
        public decimal? ProductSalePrice { get; set; }
        public int ProductStock { get; set; }
        public bool ProductIsActive { get; set; }
        public string? ProductSKU { get; set; }
        public string? CategoryName { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class AddToWishlistRequest
    {
        [Required]
        public int ProductId { get; set; }
    }
}

