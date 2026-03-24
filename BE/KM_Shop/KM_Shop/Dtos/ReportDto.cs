using System.ComponentModel.DataAnnotations;

namespace KM_Shop.Dtos
{
    public class RevenueReportDto
    {
        public DateTime Date { get; set; }
        public decimal TotalRevenue { get; set; }
        public int TotalOrders { get; set; }
        public decimal AverageOrderValue { get; set; }
    }

    public class SalesReportDto
    {
        public DateTime Date { get; set; }
        public int TotalProductsSold { get; set; }
        public int TotalOrders { get; set; }
        public decimal TotalRevenue { get; set; }
        public List<ProductSalesDto> TopProducts { get; set; } = new List<ProductSalesDto>();
    }

    public class ProductSalesDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public int QuantitySold { get; set; }
        public decimal Revenue { get; set; }
        public decimal Percentage { get; set; }
    }

    public class ReportRequest
    {
        [Required]
        public DateTime StartDate { get; set; }

        [Required]
        public DateTime EndDate { get; set; }

        public string? GroupBy { get; set; } = "day"; // day, week, month, year
    }

    public class RevenueReportResponse
    {
        public List<RevenueReportDto> Data { get; set; } = new List<RevenueReportDto>();
        public decimal TotalRevenue { get; set; }
        public int TotalOrders { get; set; }
        public decimal AverageOrderValue { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string GroupBy { get; set; } = string.Empty;
    }

    public class SalesReportResponse
    {
        public List<SalesReportDto> Data { get; set; } = new List<SalesReportDto>();
        public int TotalProductsSold { get; set; }
        public int TotalOrders { get; set; }
        public decimal TotalRevenue { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public string GroupBy { get; set; } = string.Empty;
    }

    public class DashboardStatsDto
    {
        public decimal TodayRevenue { get; set; }
        public decimal YesterdayRevenue { get; set; }
        public decimal ThisMonthRevenue { get; set; }
        public decimal LastMonthRevenue { get; set; }
        public int TodayOrders { get; set; }
        public int YesterdayOrders { get; set; }
        public int ThisMonthOrders { get; set; }
        public int LastMonthOrders { get; set; }
        public decimal RevenueGrowth { get; set; }
        public decimal OrderGrowth { get; set; }
        public List<ProductSalesDto> TopSellingProducts { get; set; } = new List<ProductSalesDto>();
        public List<RevenueReportDto> RecentRevenue { get; set; } = new List<RevenueReportDto>();
    }
}
