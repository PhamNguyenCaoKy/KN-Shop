using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;
using KM_Shop.Services.VnPay;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/payment")]
    public class PaymentController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public PaymentController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        /// <summary>
        /// VnPay payment callback
        /// </summary>
        [HttpGet("vnpay-callback")]
        public async Task<ActionResult<PaymentResponseDto>> VnPayCallback()
        {
            try
            {
                var response = await _orderService.ProcessVnPayCallbackAsync(Request.Query);
                
                if (response.Success)
                {
                    // Redirect to frontend home page with success parameters
                    var frontendUrl = $"http://localhost:3000/?orderId={response.OrderId}&transactionId={response.TransactionId}&paymentMethod={response.PaymentMethod}&paymentStatus=success";
                    return Redirect(frontendUrl);
                }
                else
                {
                    // Redirect to frontend home page with error parameters
                    var frontendUrl = $"http://localhost:3000/?orderId={response.OrderId}&errorCode={response.VnPayResponseCode}&message=Payment failed&paymentStatus=error";
                    return Redirect(frontendUrl);
                }
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while processing payment", error = ex.Message });
            }
        }

        /// <summary>
        /// Test VnPay URL generation (for development - no auth required)
        /// </summary>
        [HttpPost("test-vnpay-url")]
        public ActionResult TestVnPayUrl([FromBody] TestVnPayRequest request)
        {
            try
            {
                var paymentInfo = new PaymentInformationDto
                {
                    OrderType = "other",
                    Amount = request.Amount,
                    OrderDescription = $"OrderID:{request.OrderId}|Test payment for order {request.OrderId}",
                    Name = request.Name,
                    Phone = request.Phone,
                    Address = request.Address,
                    VoucherCode = ""
                };

                // Use VnPayService directly to generate URL
                var vnPayService = HttpContext.RequestServices.GetRequiredService<IVnPayService>();
                var paymentUrl = vnPayService.CreatePaymentUrl(paymentInfo, HttpContext, request.OrderId);
                
                return Ok(new 
                { 
                    success = true,
                    paymentUrl = paymentUrl,
                    paymentInfo = paymentInfo,
                    message = "VnPay URL generated successfully"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while generating VnPay URL", error = ex.Message });
            }
        }

        /// <summary>
        /// Test payment callback (for development)
        /// </summary>
        [HttpPost("test-callback")]
        public async Task<ActionResult> TestCallback([FromBody] PaymentResponseDto request)
        {
            try
            {
                if (request.Success && long.TryParse(request.OrderId, out var orderId))
                {
                    var result = await _orderService.UpdateOrderPaymentStatusAsync((int)orderId, true, request.TransactionId);
                    if (result)
                    {
                        return Ok(new { message = "Payment status updated successfully" });
                    }
                }

                return BadRequest(new { message = "Failed to update payment status" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating payment status", error = ex.Message });
            }
        }
    }
}
