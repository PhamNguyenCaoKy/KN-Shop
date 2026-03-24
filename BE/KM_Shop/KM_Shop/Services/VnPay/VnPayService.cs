using KM_Shop.Libraries;
using KM_Shop.Dtos;
using Microsoft.Extensions.Configuration;

namespace KM_Shop.Services.VnPay
{
    public class VnPayService : IVnPayService
    {
        private readonly IConfiguration _configuration;

        public VnPayService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        public string CreatePaymentUrl(PaymentInformationDto model, HttpContext context, int? orderId = null)
        {
            var timeZoneById = TimeZoneInfo.FindSystemTimeZoneById(_configuration["TimeZoneId"] ?? "SE Asia Standard Time");
            var timeNow = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, timeZoneById);
            var tick = orderId?.ToString() ?? DateTime.Now.Ticks.ToString();
            var pay = new VnPayLibrary();
            string scheme = context.Request.Scheme;
            string host = context.Request.Host.Value;
            string returnUrlPath = _configuration["Vnpay:PaymentBackReturnUrl"] ?? "/api/payment/vnpay-callback";
            var urlCallBack = $"{scheme}://{host}{returnUrlPath}";

            if (model.Amount <= 0)
            {
                throw new ArgumentException("Số tiền không hợp lệ.");
            }

            pay.AddRequestData("vnp_Version", _configuration["Vnpay:Version"] ?? "2.1.0");
            pay.AddRequestData("vnp_Command", _configuration["Vnpay:Command"] ?? "pay");
            pay.AddRequestData("vnp_TmnCode", _configuration["Vnpay:TmnCode"] ?? "0I70VOD3");
            pay.AddRequestData("vnp_Amount", ((long)(model.Amount * 100)).ToString());
            pay.AddRequestData("vnp_CreateDate", timeNow.ToString("yyyyMMddHHmmss"));
            pay.AddRequestData("vnp_CurrCode", _configuration["Vnpay:CurrCode"] ?? "VND");
            pay.AddRequestData("vnp_IpAddr", pay.GetIpAddress(context));
            pay.AddRequestData("vnp_Locale", _configuration["Vnpay:Locale"] ?? "vn");
            pay.AddRequestData("vnp_OrderInfo", $"{model.Address} _ {model.Phone} _ {model.Name} _ {model.VoucherCode}");
            pay.AddRequestData("vnp_OrderType", model.OrderType);
            pay.AddRequestData("vnp_ReturnUrl", urlCallBack);
            pay.AddRequestData("vnp_TxnRef", tick);

            var paymentUrl = pay.CreateRequestUrl(_configuration["Vnpay:BaseUrl"] ?? "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html", 
                _configuration["Vnpay:HashSecret"] ?? "3VEBPVWWZCL4TL4OYO7KMQRNBRA9DLGU");
            
            return paymentUrl;
        }

        public PaymentResponseDto PaymentExecute(IQueryCollection collections)
        {
            var pay = new VnPayLibrary();
            var response = pay.GetFullResponseData(collections, _configuration["Vnpay:HashSecret"] ?? "3VEBPVWWZCL4TL4OYO7KMQRNBRA9DLGU");
            return response;
        }
    }
}
