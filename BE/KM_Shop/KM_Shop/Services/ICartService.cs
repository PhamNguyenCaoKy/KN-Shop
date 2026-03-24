using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface ICartService
    {
        Task<CartSummaryDto> GetUserCartAsync(int userId);
        Task<CartDto> AddToCartAsync(int userId, AddToCartRequest request);
        Task<CartDto> UpdateCartItemAsync(int userId, int cartItemId, UpdateCartRequest request);
        Task<bool> RemoveFromCartAsync(int userId, int cartItemId);
        Task<bool> ClearCartAsync(int userId);
        Task<bool> CartItemExistsAsync(int userId, int productId);
    }
}
