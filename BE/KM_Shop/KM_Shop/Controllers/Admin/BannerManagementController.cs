using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers.Admin
{
    [ApiController]
    [Route("api/admin/banners")]
    public class BannerManagementController : ControllerBase
    {
        private readonly IBannerService _bannerService;

        public BannerManagementController(IBannerService bannerService)
        {
            _bannerService = bannerService;
        }

        /// <summary>
        /// Get all banners with filters
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<BannerResponse>>> GetBanners(
            [FromQuery] string? bannerType = null,
            [FromQuery] int? categoryId = null,
            [FromQuery] bool? isActive = null)
        {
            try
            {
                var banners = await _bannerService.GetBannersAsync(bannerType, categoryId, isActive);
                return Ok(banners);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting banners", error = ex.Message });
            }
        }

        /// <summary>
        /// Get banner by ID
        /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<BannerResponse>> GetBannerById(int id)
        {
            try
            {
                var banner = await _bannerService.GetBannerByIdAsync(id);
                if (banner == null)
                {
                    return NotFound(new { message = "Banner not found" });
                }

                return Ok(banner);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting banner", error = ex.Message });
            }
        }

        /// <summary>
        /// Create new banner
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<BannerResponse>> CreateBanner([FromBody] CreateBannerRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var banner = await _bannerService.CreateBannerAsync(request);
                return CreatedAtAction(nameof(GetBannerById), new { id = banner.Id }, banner);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating banner", error = ex.Message });
            }
        }

        /// <summary>
        /// Update banner
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<BannerResponse>> UpdateBanner(int id, [FromBody] UpdateBannerRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var banner = await _bannerService.UpdateBannerAsync(id, request);
                return Ok(banner);
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating banner", error = ex.Message });
            }
        }

        /// <summary>
        /// Delete banner
        /// </summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteBanner(int id)
        {
            try
            {
                var result = await _bannerService.DeleteBannerAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Banner not found" });
                }

                return NoContent();
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while deleting banner", error = ex.Message });
            }
        }

        /// <summary>
        /// Toggle banner status (active/inactive)
        /// </summary>
        [HttpPatch("{id}/toggle-status")]
        public async Task<ActionResult> ToggleBannerStatus(int id)
        {
            try
            {
                var result = await _bannerService.ToggleBannerStatusAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Banner not found" });
                }

                return Ok(new { message = "Banner status updated successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while toggling banner status", error = ex.Message });
            }
        }
    }
}

