using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IFAQService
    {
        // Admin methods
        Task<FAQListResponse> GetFAQsAsync(int page = 1, int pageSize = 10, string? search = null, bool? isActive = null);
        Task<FAQDto?> GetFAQByIdAsync(int id);
        Task<FAQDto> CreateFAQAsync(CreateFAQRequest request);
        Task<FAQDto> UpdateFAQAsync(int id, UpdateFAQRequest request);
        Task<bool> DeleteFAQAsync(int id);
        Task<bool> ToggleFAQStatusAsync(int id);

        // User methods
        Task<List<FAQDto>> GetActiveFAQsAsync();
    }
}
