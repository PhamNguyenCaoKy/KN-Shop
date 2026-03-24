using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers.Admin
{
    [ApiController]
    [Route("api/admin/reports")]
    public class ReportController : ControllerBase
    {
        private readonly IReportService _reportService;

        public ReportController(IReportService reportService)
        {
            _reportService = reportService;
        }

        /// <summary>
        /// Get dashboard statistics
        /// </summary>
        [HttpGet("dashboard")]
        public async Task<ActionResult<DashboardStatsDto>> GetDashboardStats()
        {
            try
            {
                var stats = await _reportService.GetDashboardStatsAsync();
                return Ok(stats);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting dashboard stats", error = ex.Message });
            }
        }

        /// <summary>
        /// Get revenue report
        /// </summary>
        [HttpPost("revenue")]
        public async Task<ActionResult<RevenueReportResponse>> GetRevenueReport([FromBody] ReportRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                if (request.StartDate > request.EndDate)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                var report = await _reportService.GetRevenueReportAsync(request);
                return Ok(report);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while generating revenue report", error = ex.Message });
            }
        }

        /// <summary>
        /// Get sales report
        /// </summary>
        [HttpPost("sales")]
        public async Task<ActionResult<SalesReportResponse>> GetSalesReport([FromBody] ReportRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                if (request.StartDate > request.EndDate)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                var report = await _reportService.GetSalesReportAsync(request);
                return Ok(report);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while generating sales report", error = ex.Message });
            }
        }

        /// <summary>
        /// Get top selling products
        /// </summary>
        [HttpGet("top-products")]
        public async Task<ActionResult<List<ProductSalesDto>>> GetTopSellingProducts(
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null,
            [FromQuery] int limit = 10)
        {
            try
            {
                var start = startDate ?? DateTime.UtcNow.AddDays(-30);
                var end = endDate ?? DateTime.UtcNow;

                if (start > end)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                var products = await _reportService.GetTopSellingProductsAsync(start, end, limit);
                return Ok(products);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting top selling products", error = ex.Message });
            }
        }

        /// <summary>
        /// Get revenue report by date range (GET method for easy testing)
        /// </summary>
        [HttpGet("revenue")]
        public async Task<ActionResult<RevenueReportResponse>> GetRevenueReportByDateRange(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] string groupBy = "day")
        {
            try
            {
                if (startDate > endDate)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                var request = new ReportRequest
                {
                    StartDate = startDate,
                    EndDate = endDate,
                    GroupBy = groupBy
                };

                var report = await _reportService.GetRevenueReportAsync(request);
                return Ok(report);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while generating revenue report", error = ex.Message });
            }
        }

        /// <summary>
        /// Get sales report by date range (GET method for easy testing)
        /// </summary>
        [HttpGet("sales")]
        public async Task<ActionResult<SalesReportResponse>> GetSalesReportByDateRange(
            [FromQuery] DateTime startDate,
            [FromQuery] DateTime endDate,
            [FromQuery] string groupBy = "day")
        {
            try
            {
                if (startDate > endDate)
                {
                    return BadRequest(new { message = "Start date cannot be greater than end date" });
                }

                var request = new ReportRequest
                {
                    StartDate = startDate,
                    EndDate = endDate,
                    GroupBy = groupBy
                };

                var report = await _reportService.GetSalesReportAsync(request);
                return Ok(report);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while generating sales report", error = ex.Message });
            }
        }
    }
}
