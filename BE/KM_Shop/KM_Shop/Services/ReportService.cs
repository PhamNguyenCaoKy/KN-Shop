using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class ReportService : IReportService
    {
        private readonly ApplicationDbContext _context;

        public ReportService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<RevenueReportResponse> GetRevenueReportAsync(ReportRequest request)
        {
            var orders = await _context.Orders
                .Where(o => o.CreatedAt >= request.StartDate && o.CreatedAt <= request.EndDate && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .ToListAsync();

            var groupedData = GroupOrdersByPeriod(orders, request.GroupBy ?? "day");

            // Tạo tất cả các ngày trong khoảng thời gian
            var allDates = GenerateAllDatesInRange(request.StartDate, request.EndDate, request.GroupBy ?? "day");
            
            var revenueData = allDates.Select(date => 
            {
                var hasData = groupedData.ContainsKey(date);
                var ordersForDate = hasData ? groupedData[date] : new List<Order>();
                
                return new RevenueReportDto
                {
                    Date = date,
                    TotalRevenue = ordersForDate.Sum(o => o.TotalAmount),
                    TotalOrders = ordersForDate.Count(),
                    AverageOrderValue = ordersForDate.Count() > 0 ? ordersForDate.Average(o => o.TotalAmount) : 0
                };
            }).OrderBy(d => d.Date).ToList();

            var totalRevenue = orders.Sum(o => o.TotalAmount);
            var totalOrders = orders.Count;
            var averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

            return new RevenueReportResponse
            {
                Data = revenueData,
                TotalRevenue = totalRevenue,
                TotalOrders = totalOrders,
                AverageOrderValue = averageOrderValue,
                StartDate = request.StartDate,
                EndDate = request.EndDate,
                GroupBy = request.GroupBy
            };
        }

        public async Task<SalesReportResponse> GetSalesReportAsync(ReportRequest request)
        {
            var orderItems = await _context.OrderItems
                .Include(oi => oi.Order)
                .Include(oi => oi.Product)
                .Where(oi => oi.Order.CreatedAt >= request.StartDate && 
                            oi.Order.CreatedAt <= request.EndDate && 
                            ((oi.Order.PaymentMethod == PaymentMethod.COD && oi.Order.Status == OrderStatus.Delivered) ||
                             (oi.Order.PaymentMethod == PaymentMethod.VnPay && oi.Order.Status == OrderStatus.Confirmed) ||
                             (oi.Order.PaymentMethod == PaymentMethod.Momo && oi.Order.Status == OrderStatus.Confirmed)))
                .ToListAsync();

            var groupedData = GroupOrderItemsByPeriod(orderItems, request.GroupBy ?? "day");

            // Tạo tất cả các ngày trong khoảng thời gian
            var allDates = GenerateAllDatesInRange(request.StartDate, request.EndDate, request.GroupBy ?? "day");

            var salesData = allDates.Select(date => 
            {
                var hasData = groupedData.ContainsKey(date);
                var orderItemsForDate = hasData ? groupedData[date] : new List<OrderItem>();
                
                var topProducts = orderItemsForDate.GroupBy(oi => oi.ProductId)
                    .Select(pg => new ProductSalesDto
                    {
                        ProductId = pg.Key,
                        ProductName = pg.First().ProductName,
                        QuantitySold = pg.Sum(oi => oi.Quantity),
                        Revenue = pg.Sum(oi => oi.TotalPrice),
                        Percentage = 0 // Will be calculated below
                    })
                    .OrderByDescending(p => p.QuantitySold)
                    .Take(5)
                    .ToList();

                return new SalesReportDto
                {
                    Date = date,
                    TotalProductsSold = orderItemsForDate.Sum(oi => oi.Quantity),
                    TotalOrders = orderItemsForDate.Select(oi => oi.OrderId).Distinct().Count(),
                    TotalRevenue = orderItemsForDate.Sum(oi => oi.TotalPrice),
                    TopProducts = topProducts
                };
            }).OrderBy(d => d.Date).ToList();

            // Calculate percentages for top products
            foreach (var sales in salesData)
            {
                var totalQuantity = sales.TopProducts.Sum(p => p.QuantitySold);
                foreach (var product in sales.TopProducts)
                {
                    product.Percentage = totalQuantity > 0 ? (decimal)product.QuantitySold / totalQuantity * 100 : 0;
                }
            }

            var totalProductsSold = orderItems.Sum(oi => oi.Quantity);
            var totalOrders = orderItems.Select(oi => oi.OrderId).Distinct().Count();
            var totalRevenue = orderItems.Sum(oi => oi.TotalPrice);

            return new SalesReportResponse
            {
                Data = salesData,
                TotalProductsSold = totalProductsSold,
                TotalOrders = totalOrders,
                TotalRevenue = totalRevenue,
                StartDate = request.StartDate,
                EndDate = request.EndDate,
                GroupBy = request.GroupBy
            };
        }

        public async Task<DashboardStatsDto> GetDashboardStatsAsync()
        {
            var today = DateTime.UtcNow.Date;
            var yesterday = today.AddDays(-1);
            var thisMonthStart = new DateTime(today.Year, today.Month, 1);
            var lastMonthStart = thisMonthStart.AddMonths(-1);
            var lastMonthEnd = thisMonthStart.AddDays(-1);

            // Today's stats - COD: Delivered, VnPay/Momo: Confirmed
            var todayOrders = await _context.Orders
                .Where(o => o.CreatedAt >= today && o.CreatedAt < today.AddDays(1) && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .ToListAsync();
            var todayRevenue = todayOrders.Sum(o => o.TotalAmount);

            // Yesterday's stats
            var yesterdayOrders = await _context.Orders
                .Where(o => o.CreatedAt >= yesterday && o.CreatedAt < today && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .ToListAsync();
            var yesterdayRevenue = yesterdayOrders.Sum(o => o.TotalAmount);

            // This month's stats
            var thisMonthOrders = await _context.Orders
                .Where(o => o.CreatedAt >= thisMonthStart && o.CreatedAt < today.AddDays(1) && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .ToListAsync();
            var thisMonthRevenue = thisMonthOrders.Sum(o => o.TotalAmount);

            // Last month's stats
            var lastMonthOrders = await _context.Orders
                .Where(o => o.CreatedAt >= lastMonthStart && o.CreatedAt <= lastMonthEnd && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .ToListAsync();
            var lastMonthRevenue = lastMonthOrders.Sum(o => o.TotalAmount);

            // Calculate growth
            var revenueGrowth = lastMonthRevenue > 0 ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;
            var orderGrowth = lastMonthOrders.Count > 0 ? ((double)(thisMonthOrders.Count - lastMonthOrders.Count) / lastMonthOrders.Count) * 100 : 0;

            // Top selling products (last 30 days)
            var topProducts = await GetTopSellingProductsAsync(today.AddDays(-30), today, 5);

            // Recent revenue (last 7 days)
            var recentRevenue = new List<RevenueReportDto>();
            for (int i = 6; i >= 0; i--)
            {
                var date = today.AddDays(-i);
                var dayOrders = await _context.Orders
                    .Where(o => o.CreatedAt >= date && o.CreatedAt < date.AddDays(1) && 
                               ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                                (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                                (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                    .ToListAsync();
                
                recentRevenue.Add(new RevenueReportDto
                {
                    Date = date,
                    TotalRevenue = dayOrders.Sum(o => o.TotalAmount),
                    TotalOrders = dayOrders.Count,
                    AverageOrderValue = dayOrders.Count > 0 ? dayOrders.Average(o => o.TotalAmount) : 0
                });
            }

            return new DashboardStatsDto
            {
                TodayRevenue = todayRevenue,
                YesterdayRevenue = yesterdayRevenue,
                ThisMonthRevenue = thisMonthRevenue,
                LastMonthRevenue = lastMonthRevenue,
                TodayOrders = todayOrders.Count,
                YesterdayOrders = yesterdayOrders.Count,
                ThisMonthOrders = thisMonthOrders.Count,
                LastMonthOrders = lastMonthOrders.Count,
                RevenueGrowth = revenueGrowth,
                OrderGrowth = (decimal)orderGrowth,
                TopSellingProducts = topProducts,
                RecentRevenue = recentRevenue
            };
        }

        public async Task<List<ProductSalesDto>> GetTopSellingProductsAsync(DateTime startDate, DateTime endDate, int limit = 10)
        {
            var productSales = await _context.OrderItems
                .Include(oi => oi.Order)
                .Include(oi => oi.Product)
                .Where(oi => oi.Order.CreatedAt >= startDate && 
                            oi.Order.CreatedAt <= endDate && 
                            oi.Order.IsPaid)
                .GroupBy(oi => oi.ProductId)
                .Select(g => new ProductSalesDto
                {
                    ProductId = g.Key,
                    ProductName = g.First().ProductName,
                    QuantitySold = g.Sum(oi => oi.Quantity),
                    Revenue = g.Sum(oi => oi.TotalPrice),
                    Percentage = 0
                })
                .OrderByDescending(p => p.QuantitySold)
                .Take(limit)
                .ToListAsync();

            // Calculate percentages
            var totalQuantity = productSales.Sum(p => p.QuantitySold);
            foreach (var product in productSales)
            {
                product.Percentage = totalQuantity > 0 ? (decimal)product.QuantitySold / totalQuantity * 100 : 0;
            }

            return productSales;
        }

        private Dictionary<DateTime, List<Order>> GroupOrdersByPeriod(List<Order> orders, string groupBy)
        {
            return groupBy.ToLower() switch
            {
                "day" => orders.GroupBy(o => o.CreatedAt.Date).ToDictionary(g => g.Key, g => g.ToList()),
                "week" => orders.GroupBy(o => GetWeekStart(o.CreatedAt)).ToDictionary(g => g.Key, g => g.ToList()),
                "month" => orders.GroupBy(o => new DateTime(o.CreatedAt.Year, o.CreatedAt.Month, 1)).ToDictionary(g => g.Key, g => g.ToList()),
                "year" => orders.GroupBy(o => new DateTime(o.CreatedAt.Year, 1, 1)).ToDictionary(g => g.Key, g => g.ToList()),
                _ => orders.GroupBy(o => o.CreatedAt.Date).ToDictionary(g => g.Key, g => g.ToList())
            };
        }

        private Dictionary<DateTime, List<OrderItem>> GroupOrderItemsByPeriod(List<OrderItem> orderItems, string groupBy)
        {
            return groupBy.ToLower() switch
            {
                "day" => orderItems.GroupBy(oi => oi.Order.CreatedAt.Date).ToDictionary(g => g.Key, g => g.ToList()),
                "week" => orderItems.GroupBy(oi => GetWeekStart(oi.Order.CreatedAt)).ToDictionary(g => g.Key, g => g.ToList()),
                "month" => orderItems.GroupBy(oi => new DateTime(oi.Order.CreatedAt.Year, oi.Order.CreatedAt.Month, 1)).ToDictionary(g => g.Key, g => g.ToList()),
                "year" => orderItems.GroupBy(oi => new DateTime(oi.Order.CreatedAt.Year, 1, 1)).ToDictionary(g => g.Key, g => g.ToList()),
                _ => orderItems.GroupBy(oi => oi.Order.CreatedAt.Date).ToDictionary(g => g.Key, g => g.ToList())
            };
        }

        private DateTime GetWeekStart(DateTime date)
        {
            var diff = (7 + (date.DayOfWeek - DayOfWeek.Monday)) % 7;
            return date.AddDays(-1 * diff).Date;
        }

        private List<DateTime> GenerateAllDatesInRange(DateTime startDate, DateTime endDate, string groupBy)
        {
            var dates = new List<DateTime>();
            
            switch (groupBy.ToLower())
            {
                case "day":
                    for (var date = startDate.Date; date <= endDate.Date; date = date.AddDays(1))
                    {
                        dates.Add(date);
                    }
                    break;
                    
                case "week":
                    var currentWeek = GetWeekStart(startDate);
                    while (currentWeek <= endDate)
                    {
                        dates.Add(currentWeek);
                        currentWeek = currentWeek.AddDays(7);
                    }
                    break;
                    
                case "month":
                    var currentMonth = new DateTime(startDate.Year, startDate.Month, 1);
                    while (currentMonth <= endDate)
                    {
                        dates.Add(currentMonth);
                        currentMonth = currentMonth.AddMonths(1);
                    }
                    break;
                    
                case "year":
                    var currentYear = new DateTime(startDate.Year, 1, 1);
                    while (currentYear <= endDate)
                    {
                        dates.Add(currentYear);
                        currentYear = currentYear.AddYears(1);
                    }
                    break;
                    
                default:
                    // Default to day
                    for (var date = startDate.Date; date <= endDate.Date; date = date.AddDays(1))
                    {
                        dates.Add(date);
                    }
                    break;
            }
            
            return dates;
        }
    }
}
