using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers.Admin
{
    [ApiController]
    [Route("api/admin/faqs")]
    public class FAQManagementController : ControllerBase
    {
        private readonly IFAQService _faqService;

        public FAQManagementController(IFAQService faqService)
        {
            _faqService = faqService;
        }

        /// <summary>
        /// Get all FAQs with pagination and filters
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<FAQListResponse>> GetFAQs(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] bool? isActive = null)
        {
            try
            {
                var faqs = await _faqService.GetFAQsAsync(page, pageSize, search, isActive);
                return Ok(faqs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting FAQs", error = ex.Message });
            }
        }

        /// <summary>
        /// Get FAQ by ID
        /// </summary>
        [HttpGet("{id}")]
        public async Task<ActionResult<FAQDto>> GetFAQById(int id)
        {
            try
            {
                var faq = await _faqService.GetFAQByIdAsync(id);
                if (faq == null)
                {
                    return NotFound(new { message = "FAQ not found" });
                }

                return Ok(faq);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting FAQ", error = ex.Message });
            }
        }

        /// <summary>
        /// Create new FAQ
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<FAQDto>> CreateFAQ([FromBody] CreateFAQRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var faq = await _faqService.CreateFAQAsync(request);
                return CreatedAtAction(nameof(GetFAQById), new { id = faq.Id }, faq);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while creating FAQ", error = ex.Message });
            }
        }

        /// <summary>
        /// Update FAQ
        /// </summary>
        [HttpPut("{id}")]
        public async Task<ActionResult<FAQDto>> UpdateFAQ(int id, [FromBody] UpdateFAQRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(ModelState);
                }

                var faq = await _faqService.UpdateFAQAsync(id, request);
                return Ok(faq);
            }
            catch (ArgumentException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating FAQ", error = ex.Message });
            }
        }

        /// <summary>
        /// Delete FAQ
        /// </summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteFAQ(int id)
        {
            try
            {
                var result = await _faqService.DeleteFAQAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "FAQ not found" });
                }

                return Ok(new { message = "FAQ deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while deleting FAQ", error = ex.Message });
            }
        }

        /// <summary>
        /// Toggle FAQ status (active/inactive)
        /// </summary>
        [HttpPut("{id}/toggle-status")]
        public async Task<ActionResult> ToggleFAQStatus(int id)
        {
            try
            {
                var result = await _faqService.ToggleFAQStatusAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "FAQ not found" });
                }

                return Ok(new { message = "FAQ status updated successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while updating FAQ status", error = ex.Message });
            }
        }
    }
}
