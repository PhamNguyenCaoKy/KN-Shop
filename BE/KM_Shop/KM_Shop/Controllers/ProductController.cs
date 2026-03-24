using Microsoft.AspNetCore.Mvc;
using KM_Shop.Dtos;
using KM_Shop.Services;

namespace KM_Shop.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ProductController : ControllerBase
    {
        private readonly IUserProductService _userProductService;

        public ProductController(IUserProductService userProductService)
        {
            _userProductService = userProductService;
        }

        [HttpGet]
        public async Task<ActionResult<UserProductListResponse>> GetProducts([FromQuery] ProductSearchRequest request)
        {
            try
            {
                var result = await _userProductService.GetProductsAsync(request);
                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<UserProductResponse>> GetProduct(int id)
        {
            try
            {
                var product = await _userProductService.GetProductByIdAsync(id);
                if (product == null)
                {
                    return NotFound(new { message = "Không tìm thấy sản phẩm" });
                }
                return Ok(product);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("featured")]
        public async Task<ActionResult<List<UserProductResponse>>> GetFeaturedProducts([FromQuery] int count = 8)
        {
            try
            {
                var products = await _userProductService.GetFeaturedProductsAsync(count);
                return Ok(products);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("{id}/related")]
        public async Task<ActionResult<List<UserProductResponse>>> GetRelatedProducts(int id, [FromQuery] int count = 4)
        {
            try
            {
                var products = await _userProductService.GetRelatedProductsAsync(id, count);
                return Ok(products);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("categories")]
        public async Task<ActionResult<List<UserCategoryResponse>>> GetCategories()
        {
            try
            {
                var categories = await _userProductService.GetAllCategoriesAsync();
                return Ok(categories);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("categories/tree")]
        public async Task<ActionResult<UserCategoryTreeResponse>> GetCategoryTree()
        {
            try
            {
                var tree = await _userProductService.GetCategoryTreeAsync();
                return Ok(tree);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        [HttpGet("brands")]
        public async Task<ActionResult<List<string>>> GetBrands()
        {
            try
            {
                var brands = await _userProductService.GetBrandsAsync();
                return Ok(brands);
            }
            catch (Exception ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }
    }
}

