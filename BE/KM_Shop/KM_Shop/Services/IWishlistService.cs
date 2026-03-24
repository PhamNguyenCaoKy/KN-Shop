using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IWishlistService
    {
        Task<List<WishlistItemResponse>> GetUserWishlistAsync(int userId);
        Task<WishlistItemResponse> AddToWishlistAsync(int userId, AddToWishlistRequest request);
        Task<bool> RemoveFromWishlistAsync(int userId, int wishlistItemId);
        Task<bool> RemoveFromWishlistByProductIdAsync(int userId, int productId);
        Task<bool> IsInWishlistAsync(int userId, int productId);
    }
}

