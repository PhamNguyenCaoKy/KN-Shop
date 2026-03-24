using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public interface IOrderManagementService
    {
        Task<OrderListResponse> GetOrdersAsync(int page = 1, int pageSize = 10, OrderStatus? status = null, string? search = null);
        Task<OrderDto?> GetOrderByIdAsync(int orderId);
        Task<OrderDto> UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest request);
        Task<OrderStatisticsDto> GetOrderStatisticsAsync();
        Task<bool> DeleteOrderAsync(int orderId);
    }
}
