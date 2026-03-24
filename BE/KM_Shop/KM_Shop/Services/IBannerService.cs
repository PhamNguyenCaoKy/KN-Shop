using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IBannerService
    {
        Task<List<BannerResponse>> GetBannersAsync(string? bannerType = null, int? categoryId = null, bool? isActive = null);
        Task<BannerResponse?> GetBannerByIdAsync(int id);
        Task<BannerResponse> CreateBannerAsync(CreateBannerRequest request);
        Task<BannerResponse> UpdateBannerAsync(int id, UpdateBannerRequest request);
        Task<bool> DeleteBannerAsync(int id);
        Task<bool> ToggleBannerStatusAsync(int id);
        Task<BannerResponse?> GetActiveBannerByTypeAsync(string bannerType, int? categoryId = null);
        Task<List<BannerResponse>> GetActiveBannersByTypeAsync(string bannerType, int? categoryId = null);
    }
}

