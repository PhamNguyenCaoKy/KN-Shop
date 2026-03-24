using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/user")]
    public class UserAccountController : ControllerBase
    {
        private readonly IUserAccountService _userAccountService;

        public UserAccountController(IUserAccountService userAccountService)
        {
            _userAccountService = userAccountService;
        }

        /// <summary>
        /// Get user profile
        /// </summary>
        [HttpGet("profile")]
        public async Task<ActionResult<UserAccountDto>> GetProfile()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var profile = await _userAccountService.GetUserProfileAsync(userId);
                if (profile == null)
                {
                    return NotFound(new { message = "User not found" });
                }

                return Ok(profile);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting profile", error = ex.Message });
            }
        }

        /// <summary>
        /// Update user profile
        /// </summary>
        [HttpPut("profile")]
        public async Task<ActionResult<UserAccountDto>> UpdateProfile([FromBody] UpdateProfileRequest request)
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

                var profile = await _userAccountService.UpdateProfileAsync(userId, request);
                return Ok(profile);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating profile", error = ex.Message });
            }
        }

        /// <summary>
        /// Change password
        /// </summary>
        [HttpPut("change-password")]
        public async Task<ActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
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

                var result = await _userAccountService.ChangePasswordAsync(userId, request);
                if (!result)
                {
                    return BadRequest(new { message = "Current password is incorrect" });
                }

                return Ok(new { message = "Password changed successfully" });
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while changing password", error = ex.Message });
            }
        }

        /// <summary>
        /// Get order history
        /// </summary>
        [HttpGet("orders")]
        public async Task<ActionResult<UserOrderListResponse>> GetOrderHistory(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                // Log for debugging
                Console.WriteLine($"[GetOrderHistory] UserId from session: {userId}, Page: {page}, PageSize: {pageSize}");

                var orders = await _userAccountService.GetOrderHistoryAsync(userId, page, pageSize);
                
                // Log result
                Console.WriteLine($"[GetOrderHistory] Found {orders.Orders.Count} orders for user {userId}, Total: {orders.TotalCount}");
                
                return Ok(orders);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[GetOrderHistory] Error: {ex.Message}\n{ex.StackTrace}");
                return StatusCode(500, new { message = "An error occurred while getting order history", error = ex.Message });
            }
        }

        /// <summary>
        /// Get order by ID
        /// </summary>
        [HttpGet("orders/{orderId}")]
        public async Task<ActionResult<UserOrderHistoryDto>> GetOrderById(int orderId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var order = await _userAccountService.GetOrderByIdAsync(userId, orderId);
                if (order == null)
                {
                    return NotFound(new { message = "Order not found" });
                }

                return Ok(order);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting order", error = ex.Message });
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
