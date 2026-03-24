using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IAuthService
    {
        Task<AuthResponse> LoginAsync(LoginRequest request);
        Task<AuthResponse> RegisterAsync(RegisterRequest request);
        Task<AuthResponse> LogoutAsync();
        Task<UserDto?> GetCurrentUserAsync();
    }
}
