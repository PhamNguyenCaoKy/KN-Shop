using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/banner")]
    public class BannerController : ControllerBase
    {
        private readonly IBannerService _bannerService;

        public BannerController(IBannerService bannerService)
        {
            _bannerService = bannerService;
        }

        /// <summary>
        /// Get active banner by type (Home or Category)
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<BannerResponse>>> GetActiveBanners(
            [FromQuery] string bannerType = "Home",
            [FromQuery] int? categoryId = null)
        {
            try
            {
                var banners = await _bannerService.GetActiveBannersByTypeAsync(bannerType, categoryId);
                return Ok(banners);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting banners", error = ex.Message });
            }
        }
    }
}

