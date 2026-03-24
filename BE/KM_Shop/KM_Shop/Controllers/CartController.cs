using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class CartController : ControllerBase
    {
        private readonly ICartService _cartService;

        public CartController(ICartService cartService)
        {
            _cartService = cartService;
        }

        /// <summary>
        /// Get user's cart
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<CartSummaryDto>> GetCart()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var cart = await _cartService.GetUserCartAsync(userId);
                return Ok(cart);
            }
            catch (Exception)
            {
                return BadRequest(new { message = "An error occurred while getting cart" });
            }
        }

        /// <summary>
        /// Add item to cart
        /// </summary>
        [HttpPost("add")]
        public async Task<ActionResult<CartDto>> AddToCart([FromBody] AddToCartRequest request)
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

                var cartItem = await _cartService.AddToCartAsync(userId, request);
                return Ok(cartItem);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while adding item to cart" });
            }
        }

        /// <summary>
        /// Update cart item quantity
        /// </summary>
        [HttpPut("{cartItemId}")]
        public async Task<ActionResult<CartDto>> UpdateCartItem(int cartItemId, [FromBody] UpdateCartRequest request)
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

                var cartItem = await _cartService.UpdateCartItemAsync(userId, cartItemId, request);
                return Ok(cartItem);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while updating cart item" });
            }
        }

        /// <summary>
        /// Remove item from cart
        /// </summary>
        [HttpDelete("{cartItemId}")]
        public async Task<ActionResult> RemoveFromCart(int cartItemId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var result = await _cartService.RemoveFromCartAsync(userId, cartItemId);
                
                if (!result)
                {
                    return NotFound(new { message = "Cart item not found" });
                }

                return Ok(new { message = "Item removed from cart successfully" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while removing item from cart" });
            }
        }

        /// <summary>
        /// Clear entire cart
        /// </summary>
        [HttpDelete("clear")]
        public async Task<ActionResult> ClearCart()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var result = await _cartService.ClearCartAsync(userId);
                
                if (!result)
                {
                    return NotFound(new { message = "Cart is already empty" });
                }

                return Ok(new { message = "Cart cleared successfully" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while clearing cart" });
            }
        }

        /// <summary>
        /// Check if product exists in cart
        /// </summary>
        [HttpGet("check/{productId}")]
        public async Task<ActionResult<bool>> CheckCartItem(int productId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var exists = await _cartService.CartItemExistsAsync(userId, productId);
                return Ok(exists);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while checking cart item" });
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
