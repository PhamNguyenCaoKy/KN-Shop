using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/wishlist")]
    public class WishlistController : ControllerBase
    {
        private readonly IWishlistService _wishlistService;

        public WishlistController(IWishlistService wishlistService)
        {
            _wishlistService = wishlistService;
        }

        /// <summary>
        /// Get user's wishlist
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<WishlistItemResponse>>> GetWishlist()
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var wishlist = await _wishlistService.GetUserWishlistAsync(userId);
                return Ok(wishlist);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while getting wishlist" });
            }
        }

        /// <summary>
        /// Add item to wishlist
        /// </summary>
        [HttpPost("add")]
        public async Task<ActionResult<WishlistItemResponse>> AddToWishlist([FromBody] AddToWishlistRequest request)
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

                var wishlistItem = await _wishlistService.AddToWishlistAsync(userId, request);
                return Ok(wishlistItem);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while adding item to wishlist" });
            }
        }

        /// <summary>
        /// Remove item from wishlist by wishlist item ID
        /// </summary>
        [HttpDelete("{wishlistItemId}")]
        public async Task<ActionResult> RemoveFromWishlist(int wishlistItemId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var result = await _wishlistService.RemoveFromWishlistAsync(userId, wishlistItemId);
                
                if (!result)
                {
                    return NotFound(new { message = "Wishlist item not found" });
                }

                return Ok(new { message = "Item removed from wishlist successfully" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while removing item from wishlist" });
            }
        }

        /// <summary>
        /// Remove item from wishlist by product ID
        /// </summary>
        [HttpDelete("product/{productId}")]
        public async Task<ActionResult> RemoveFromWishlistByProductId(int productId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Unauthorized(new { message = "Chưa đăng nhập" });
                }

                var result = await _wishlistService.RemoveFromWishlistByProductIdAsync(userId, productId);
                
                if (!result)
                {
                    return NotFound(new { message = "Product not found in wishlist" });
                }

                return Ok(new { message = "Item removed from wishlist successfully" });
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while removing item from wishlist" });
            }
        }

        /// <summary>
        /// Check if product is in wishlist
        /// </summary>
        [HttpGet("check/{productId}")]
        public async Task<ActionResult<bool>> CheckWishlistItem(int productId)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == 0)
                {
                    return Ok(false);
                }

                var exists = await _wishlistService.IsInWishlistAsync(userId, productId);
                return Ok(exists);
            }
            catch (Exception)
            {
                return StatusCode(500, new { message = "An error occurred while checking wishlist item" });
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

