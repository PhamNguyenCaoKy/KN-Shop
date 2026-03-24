using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers.Admin
{
    [ApiController]
    [Route("api/admin/popup-notifications")]
    public class PopupNotificationManagementController : ControllerBase
    {
        private readonly IPopupNotificationService _popupNotificationService;

        public PopupNotificationManagementController(IPopupNotificationService popupNotificationService)
        {
            _popupNotificationService = popupNotificationService;
        }

        /// <summary>
        /// Get all popup notifications with filters
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<PopupNotificationResponse>>> GetPopupNotifications(
            [FromQuery] bool? isActive = null)
        {
            try
            {
                var popups = await _popupNotificationService.GetPopupNotificationsAsync(isActive);
                return Ok(popups);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting popup notifications", error = ex.Message });
            }
        }

        /// <summary>
        /// Get popup notification by ID
        /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<PopupNotificationResponse>> GetPopupNotificationById(int id)
        {
            try
            {
                var popup = await _popupNotificationService.GetPopupNotificationByIdAsync(id);
                if (popup == null)
                {
                    return NotFound(new { message = "Popup notification not found" });
                }

                return Ok(popup);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting popup notification", error = ex.Message });
            }
        }

        /// <summary>
        /// Create new popup notification
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<PopupNotificationResponse>> CreatePopupNotification([FromBody] CreatePopupNotificationRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var popup = await _popupNotificationService.CreatePopupNotificationAsync(request);
                return CreatedAtAction(nameof(GetPopupNotificationById), new { id = popup.Id }, popup);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating popup notification", error = ex.Message });
            }
        }

        /// <summary>
        /// Update popup notification
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<PopupNotificationResponse>> UpdatePopupNotification(int id, [FromBody] UpdatePopupNotificationRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var popup = await _popupNotificationService.UpdatePopupNotificationAsync(id, request);
                return Ok(popup);
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating popup notification", error = ex.Message });
            }
        }

        /// <summary>
        /// Delete popup notification
        /// </summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeletePopupNotification(int id)
        {
            try
            {
                var result = await _popupNotificationService.DeletePopupNotificationAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Popup notification not found" });
                }

                return NoContent();
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while deleting popup notification", error = ex.Message });
            }
        }

        /// <summary>
        /// Toggle popup notification status (active/inactive)
        /// </summary>
        [HttpPatch("{id}/toggle-status")]
        public async Task<ActionResult> TogglePopupNotificationStatus(int id)
        {
            try
            {
                var result = await _popupNotificationService.TogglePopupNotificationStatusAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Popup notification not found" });
                }

                return Ok(new { message = "Popup notification status updated successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while toggling popup notification status", error = ex.Message });
            }
        }
    }
}


