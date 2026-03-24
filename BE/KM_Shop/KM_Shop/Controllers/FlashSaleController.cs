using Microsoft.AspNetCore.Mvc;
using KM_Shop.Dtos;
using KM_Shop.Services;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FlashSaleController : ControllerBase
    {
        private readonly IFlashSaleService _flashSaleService;

        public FlashSaleController(IFlashSaleService flashSaleService)
        {
            _flashSaleService = flashSaleService;
        }

        [HttpGet]
        public async Task<ActionResult<List<FlashSaleResponse>>> GetActiveFlashSales()
        {
            try
            {
                var flashSales = await _flashSaleService.GetActiveFlashSalesAsync();
                return Ok(flashSales);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{id}/products")]
        public async Task<ActionResult<List<UserFlashSaleProductResponse>>> GetFlashSaleProducts(int id)
        {
            try
            {
                var products = await _flashSaleService.GetFlashSaleProductsAsync(id);
                return Ok(products);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("products/all")]
        public async Task<ActionResult<List<UserFlashSaleProductResponse>>> GetAllActiveFlashSaleProducts()
        {
            try
            {
                var products = await _flashSaleService.GetAllActiveFlashSaleProductsAsync();
                return Ok(products);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("products/{productId}")]
        public async Task<ActionResult<UserFlashSaleProductResponse>> GetFlashSaleProduct(int productId)
        {
            try
            {
                var product = await _flashSaleService.GetFlashSaleProductByIdAsync(productId);
                if (product == null)
                {
                    return NotFound(new { message = "Không tìm thấy sản phẩm trong flash sale" });
                }
                return Ok(product);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}


