using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IOrderService
    {
        Task<OrderSummaryDto> CreateOrderAsync(int userId, CheckoutRequest request);
        Task<OrderSummaryDto> CreateBuyNowOrderAsync(int userId, BuyNowCheckoutRequest request);
        Task<string> CreateVnPayPaymentUrlAsync(int orderId, HttpContext context);
        Task<PaymentResponseDto> ProcessVnPayCallbackAsync(IQueryCollection collections);
        Task<bool> UpdateOrderPaymentStatusAsync(int orderId, bool isPaid, string? transactionId = null);
    }
}
