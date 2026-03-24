using Microsoft.AspNetCore.Mvc;
using KM_Shop.Services;
using KM_Shop.Dtos;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/faq")]
    public class FAQController : ControllerBase
    {
        private readonly IFAQService _faqService;

        public FAQController(IFAQService faqService)
        {
            _faqService = faqService;
        }

        /// <summary>
        /// Get all active FAQs for users
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<FAQDto>>> GetActiveFAQs()
        {
            try
            {
                var faqs = await _faqService.GetActiveFAQsAsync();
                return Ok(faqs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = "An error occurred while getting FAQs", error = ex.Message });
            }
        }
    }
}
