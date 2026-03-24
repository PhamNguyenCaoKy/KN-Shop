using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IReportService
    {
        Task<RevenueReportResponse> GetRevenueReportAsync(ReportRequest request);
        Task<SalesReportResponse> GetSalesReportAsync(ReportRequest request);
        Task<DashboardStatsDto> GetDashboardStatsAsync();
        Task<List<ProductSalesDto>> GetTopSellingProductsAsync(DateTime startDate, DateTime endDate, int limit = 10);
    }
}
