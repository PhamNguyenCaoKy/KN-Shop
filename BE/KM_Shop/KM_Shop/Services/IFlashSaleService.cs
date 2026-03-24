using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IFlashSaleService
    {
        // Admin methods
        Task<FlashSaleListResponse> GetFlashSalesAsync(int page = 1, int pageSize = 10, string? search = null, bool? isActive = null);
        Task<FlashSaleDetailResponse?> GetFlashSaleByIdAsync(int id);
        Task<FlashSaleResponse> CreateFlashSaleAsync(CreateFlashSaleRequest request);
        Task<FlashSaleResponse?> UpdateFlashSaleAsync(int id, UpdateFlashSaleRequest request);
        Task<bool> DeleteFlashSaleAsync(int id);
        Task<bool> ToggleFlashSaleStatusAsync(int id);
        Task<FlashSaleProductResponse> AddProductToFlashSaleAsync(int flashSaleId, AddProductToFlashSaleRequest request);
        Task<FlashSaleProductResponse?> UpdateFlashSaleProductAsync(int flashSaleId, int productId, UpdateFlashSaleProductRequest request);
        Task<bool> RemoveProductFromFlashSaleAsync(int flashSaleId, int productId);

        // User methods
        Task<List<FlashSaleResponse>> GetActiveFlashSalesAsync();
        Task<List<UserFlashSaleProductResponse>> GetFlashSaleProductsAsync(int flashSaleId);
        Task<UserFlashSaleProductResponse?> GetFlashSaleProductByIdAsync(int productId);
        Task<List<UserFlashSaleProductResponse>> GetAllActiveFlashSaleProductsAsync();

        // Stock management methods
        Task<bool> DecrementFlashSaleStockAsync(int productId, int quantity);
        Task<decimal?> GetActiveFlashSalePriceAsync(int productId);
    }
}


