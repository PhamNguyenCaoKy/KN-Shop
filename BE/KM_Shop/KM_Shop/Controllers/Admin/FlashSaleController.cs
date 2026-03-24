using Microsoft.AspNetCore.Mvc;
using KM_Shop.Dtos;
using KM_Shop.Services;

namespace KM_Shop.Controllers.Admin
{
    [ApiController]
    [Route("api/admin/[controller]")]
    public class FlashSaleController : ControllerBase
    {
        private readonly IFlashSaleService _flashSaleService;

        public FlashSaleController(IFlashSaleService flashSaleService)
        {
            _flashSaleService = flashSaleService;
        }

        [HttpGet]
        public async Task<ActionResult<FlashSaleListResponse>> GetFlashSales(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] string? search = null,
            [FromQuery] bool? isActive = null)
        {
            try
            {
                var result = await _flashSaleService.GetFlashSalesAsync(page, pageSize, search, isActive);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<FlashSaleDetailResponse>> GetFlashSale(int id)
        {
            try
            {
                var flashSale = await _flashSaleService.GetFlashSaleByIdAsync(id);
                if (flashSale == null)
                {
                    return NotFound(new { message = "Không tìm thấy flash sale" });
                }
                return Ok(flashSale);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpPost]
        public async Task<ActionResult<FlashSaleResponse>> CreateFlashSale([FromBody] CreateFlashSaleRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(new { message = "Dữ liệu không hợp lệ", errors = ModelState });
                }

                var flashSale = await _flashSaleService.CreateFlashSaleAsync(request);
                return CreatedAtAction(nameof(GetFlashSale), new { id = flashSale.Id }, flashSale);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<FlashSaleResponse>> UpdateFlashSale(int id, [FromBody] UpdateFlashSaleRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(new { message = "Dữ liệu không hợp lệ", errors = ModelState });
                }

                var flashSale = await _flashSaleService.UpdateFlashSaleAsync(id, request);
                if (flashSale == null)
                {
                    return NotFound(new { message = "Không tìm thấy flash sale" });
                }

                return Ok(flashSale);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteFlashSale(int id)
        {
            try
            {
                var result = await _flashSaleService.DeleteFlashSaleAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Không tìm thấy flash sale" });
                }

                return Ok(new { message = "Xóa flash sale thành công" });
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpPatch("{id}/toggle-status")]
        public async Task<ActionResult> ToggleFlashSaleStatus(int id)
        {
            try
            {
                var result = await _flashSaleService.ToggleFlashSaleStatusAsync(id);
                if (!result)
                {
                    return NotFound(new { message = "Không tìm thấy flash sale" });
                }

                return Ok(new { message = "Cập nhật trạng thái flash sale thành công" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpPost("{flashSaleId}/products")]
        public async Task<ActionResult<FlashSaleProductResponse>> AddProduct([FromRoute] int flashSaleId, [FromBody] AddProductToFlashSaleRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(new { message = "Dữ liệu không hợp lệ", errors = ModelState });
                }

                var result = await _flashSaleService.AddProductToFlashSaleAsync(flashSaleId, request);
                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpPut("{flashSaleId}/products/{productId}")]
        public async Task<ActionResult<FlashSaleProductResponse>> UpdateProduct(
            [FromRoute] int flashSaleId,
            [FromRoute] int productId,
            [FromBody] UpdateFlashSaleProductRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                {
                    return BadRequest(new { message = "Dữ liệu không hợp lệ", errors = ModelState });
                }

                var result = await _flashSaleService.UpdateFlashSaleProductAsync(flashSaleId, productId, request);
                if (result == null)
                {
                    return NotFound(new { message = "Không tìm thấy sản phẩm trong flash sale" });
                }

                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }

        [HttpDelete("{flashSaleId}/products/{productId}")]
        public async Task<ActionResult> RemoveProduct([FromRoute] int flashSaleId, [FromRoute] int productId)
        {
            try
            {
                var result = await _flashSaleService.RemoveProductFromFlashSaleAsync(flashSaleId, productId);
                if (!result)
                {
                    return NotFound(new { message = "Không tìm thấy sản phẩm trong flash sale" });
                }

                return Ok(new { message = "Xóa sản phẩm khỏi flash sale thành công" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Lỗi server: {ex.Message}" });
            }
        }
    }
}


