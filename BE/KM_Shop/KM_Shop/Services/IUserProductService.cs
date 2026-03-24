using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IUserProductService
    {
        Task<UserProductListResponse> GetProductsAsync(ProductSearchRequest request);
        Task<UserProductResponse?> GetProductByIdAsync(int id);
        Task<List<UserProductResponse>> GetFeaturedProductsAsync(int count = 8);
        Task<List<UserProductResponse>> GetRelatedProductsAsync(int productId, int count = 4);
        Task<UserCategoryTreeResponse> GetCategoryTreeAsync();
        Task<List<UserCategoryResponse>> GetAllCategoriesAsync();
        Task<List<string>> GetBrandsAsync();
    }
}

