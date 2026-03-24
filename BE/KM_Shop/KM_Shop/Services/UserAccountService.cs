using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;
using BCrypt.Net;

namespace KM_Shop.Services
{
    public class UserAccountService : IUserAccountService
    {
        private readonly ApplicationDbContext _context;

        public UserAccountService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<UserAccountDto?> GetUserProfileAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                return null;

            return new UserAccountDto
            {
                Id = user.Id,
                Username = user.Username,
                Email = user.Email,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                Address = user.Address,
                IsActive = user.IsActive,
                IsAdmin = user.IsAdmin,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt
            };
        }

        public async Task<UserAccountDto> UpdateProfileAsync(int userId, UpdateProfileRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new ArgumentException("User not found");

            user.FullName = request.FullName;
            user.PhoneNumber = request.PhoneNumber;
            user.Address = request.Address;
            user.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new UserAccountDto
            {
                Id = user.Id,
                Username = user.Username,
                Email = user.Email,
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber,
                Address = user.Address,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt,
                UpdatedAt = user.UpdatedAt
            };
        }

        public async Task<bool> ChangePasswordAsync(int userId, ChangePasswordRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new ArgumentException("User not found");

            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
                return false;

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            user.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<UserOrderListResponse> GetOrderHistoryAsync(int userId, int page = 1, int pageSize = 10)
        {
            // Log for debugging
            Console.WriteLine($"[GetOrderHistoryAsync] Querying orders for UserId: {userId}");
            
            // Check all orders for debugging
            var allOrdersCount = await _context.Orders.CountAsync();
            var allOrdersForUser = await _context.Orders
                .Where(o => o.UserId == userId)
                .Select(o => new { o.Id, o.OrderNumber, o.UserId, o.CreatedAt })
                .ToListAsync();
            
            Console.WriteLine($"[GetOrderHistoryAsync] Total orders in DB: {allOrdersCount}");
            Console.WriteLine($"[GetOrderHistoryAsync] Orders for user {userId}: {allOrdersForUser.Count}");
            if (allOrdersForUser.Any())
            {
                Console.WriteLine($"[GetOrderHistoryAsync] Sample order: {string.Join(", ", allOrdersForUser.Take(3).Select(o => $"Id={o.Id}, UserId={o.UserId}, OrderNumber={o.OrderNumber}"))}");
            }

            var query = _context.Orders
                .Where(o => o.UserId == userId)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                .AsQueryable();

            var totalCount = await query.CountAsync();
            Console.WriteLine($"[GetOrderHistoryAsync] Total count after filter: {totalCount}");

            var orders = await query
                .OrderByDescending(o => o.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            Console.WriteLine($"[GetOrderHistoryAsync] Orders retrieved: {orders.Count}");

            var orderDtos = orders.Select(o => new UserOrderListDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                TotalAmount = o.TotalAmount,
                Status = o.Status,
                PaymentMethod = o.PaymentMethod,
                IsPaid = o.IsPaid,
                PaidAt = o.PaidAt,
                CreatedAt = o.CreatedAt,
                ProductNames = o.OrderItems.Select(oi => oi.ProductName).ToList()
            }).ToList();

            return new UserOrderListResponse
            {
                Orders = orderDtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            };
        }

        public async Task<UserOrderHistoryDto?> GetOrderByIdAsync(int userId, int orderId)
        {
            var order = await _context.Orders
                .Where(o => o.Id == orderId && o.UserId == userId)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                .FirstOrDefaultAsync();

            if (order == null)
                return null;

            return new UserOrderHistoryDto
            {
                Id = order.Id,
                OrderNumber = order.OrderNumber,
                SubTotal = order.SubTotal,
                ShippingFee = order.ShippingFee,
                TotalAmount = order.TotalAmount,
                Status = order.Status,
                PaymentMethod = order.PaymentMethod,
                IsPaid = order.IsPaid,
                CustomerName = order.CustomerName,
                CustomerPhone = order.CustomerPhone,
                CustomerAddress = order.CustomerAddress,
                Notes = order.Notes,
                PaidAt = order.PaidAt,
                CreatedAt = order.CreatedAt,
                OrderItems = order.OrderItems.Select(oi => new OrderItemDto
                {
                    Id = oi.Id,
                    OrderId = oi.OrderId,
                    ProductId = oi.ProductId,
                    ProductName = oi.ProductName,
                    ProductImage = oi.ProductImage,
                    SelectedAttributes = oi.SelectedAttributes,
                    UnitPrice = oi.UnitPrice,
                    Quantity = oi.Quantity,
                    TotalPrice = oi.TotalPrice,
                    Product = new ProductDto
                    {
                        Id = oi.Product.Id,
                        Name = oi.Product.Name,
                        Description = oi.Product.Description,
                        Price = oi.Product.Price,
                        SalePrice = oi.Product.SalePrice,
                        SKU = oi.Product.SKU,
                        Stock = oi.Product.Stock,
                        ImageUrl = oi.Product.ImageUrl,
                        IsActive = oi.Product.IsActive,
                        CategoryId = oi.Product.CategoryId
                    }
                }).ToList()
            };
        }
    }
}
