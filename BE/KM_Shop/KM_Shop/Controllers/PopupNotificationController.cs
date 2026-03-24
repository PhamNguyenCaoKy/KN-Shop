using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/popup-notification")]
    public class PopupNotificationController : ControllerBase
    {
        private readonly IPopupNotificationService _popupNotificationService;

        public PopupNotificationController(IPopupNotificationService popupNotificationService)
        {
            _popupNotificationService = popupNotificationService;
        }

        /// <summary>
        /// Get active popup notification
        /// </summary>
        [HttpGet("active")]
        public async Task<ActionResult<PopupNotificationResponse>> GetActivePopupNotification()
        {
            try
            {
                var popup = await _popupNotificationService.GetActivePopupNotificationAsync();
                if (popup == null)
                {
                    return NotFound(new { message = "No active popup notification found" });
                }

                return Ok(popup);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting popup notification", error = ex.Message });
            }
        }
    }
}


