using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IUserAccountService
    {
        Task<UserAccountDto?> GetUserProfileAsync(int userId);
        Task<UserAccountDto> UpdateProfileAsync(int userId, UpdateProfileRequest request);
        Task<bool> ChangePasswordAsync(int userId, ChangePasswordRequest request);
        Task<UserOrderListResponse> GetOrderHistoryAsync(int userId, int page = 1, int pageSize = 10);
        Task<UserOrderHistoryDto?> GetOrderByIdAsync(int userId, int orderId);
    }
}
