using KM_Shop.Dtos;

namespace KM_Shop.Services.VnPay
{
    public interface IVnPayService
    {
        string CreatePaymentUrl(PaymentInformationDto model, HttpContext context, int? orderId = null);
        PaymentResponseDto PaymentExecute(IQueryCollection collections);
    }
}
