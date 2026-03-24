using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class CreatePopupNotificationRequest
    {
        [Required]
        [MaxLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        public bool IsActive { get; set; } = true;
    }

    public class UpdatePopupNotificationRequest
    {
        [Required]
        [MaxLength(500)]
        public string ImageUrl { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? LinkUrl { get; set; }

        public bool IsActive { get; set; } = true;
    }

    public class PopupNotificationResponse
    {
        public int Id { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? LinkUrl { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}

