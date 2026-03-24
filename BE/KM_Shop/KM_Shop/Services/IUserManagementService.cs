using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IUserManagementService
    {
        Task<UserListResponse> GetUsersAsync(int page = 1, int pageSize = 10, bool? isActive = null, bool? isAdmin = null, string? search = null);
        Task<UserManagementDto?> GetUserByIdAsync(int userId);
        Task<UserManagementDto> UpdateUserStatusAsync(int userId, UpdateUserStatusRequest request);
        Task<UserManagementDto> UpdateUserRoleAsync(int userId, UpdateUserRoleRequest request);
        Task<UserStatisticsDto> GetUserStatisticsAsync();
        Task<bool> DeleteUserAsync(int userId);
    }
}
