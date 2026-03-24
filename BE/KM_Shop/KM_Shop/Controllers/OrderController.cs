using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/order")]
    public class OrderController : ControllerBase
    {
        private readonly IOrderService _orderService;

        public OrderController(IOrderService orderService)
        {
            _orderService = orderService;
        }

        /// <summary>
        /// Test create order (no auth required for testing)
        /// </summary>
        [HttpPost("test-checkout")]
        public async Task<ActionResult> TestCheckout([FromBody] CheckoutRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                // Use a test user ID for testing
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }
                var order = await _orderService.CreateOrderAsync(userId, request);
                
                return Ok(new 
                { 
                    success = true,
                    orderId = order.OrderId,
                    orderNumber = order.OrderNumber,
                    totalAmount = order.TotalAmount,
                    paymentMethod = order.PaymentMethod,
                    isPaid = order.IsPaid,
                    status = order.Status,
                    message = "Order created successfully"
                });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating order", error = ex.Message });
            }
        }

        /// <summary>
        /// Test create buy now order (no auth required for testing)
        /// </summary>
        [HttpPost("test-buy-now")]
        public async Task<ActionResult> TestBuyNow([FromBody] BuyNowCheckoutRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                // Use a test user ID for testing
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }
                var order = await _orderService.CreateBuyNowOrderAsync(userId, request);
                
                return Ok(new 
                { 
                    success = true,
                    orderId = order.OrderId,
                    orderNumber = order.OrderNumber,
                    totalAmount = order.TotalAmount,
                    paymentMethod = order.PaymentMethod,
                    isPaid = order.IsPaid,
                    status = order.Status,
                    message = "Buy now order created successfully"
                });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating buy now order", error = ex.Message });
            }
        }

        /// <summary>
        /// Create order (checkout)
        /// </summary>
        [HttpPost("checkout")]
        public async Task<ActionResult<OrderSummaryDto>> Checkout([FromBody] CheckoutRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var order = await _orderService.CreateOrderAsync(userId, request);
                return Ok(order);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating order", error = ex.Message });
            }
        }

        /// <summary>
        /// Create VnPay payment URL
        /// </summary>
        [HttpPost("{orderId}/vnpay-url")]
        public async Task<ActionResult> CreateVnPayPaymentUrl(int orderId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var paymentUrl = await _orderService.CreateVnPayPaymentUrlAsync(orderId, HttpContext);
                return Ok(new { paymentUrl });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating payment URL", error = ex.Message });
            }
        }

        private int GetCurrentUserId()
        {
            var userIdString = HttpContext.Session.GetString("UserId");
            if (string.IsNullOrEmpty(userIdString) || !int.TryParse(userIdString, out int userId))
            {
                return 0;
            }
            return userId;
        }
    }
}
