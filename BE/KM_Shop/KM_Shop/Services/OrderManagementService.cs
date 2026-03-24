using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class OrderManagementService : IOrderManagementService
    {
        private readonly ApplicationDbContext _context;

        public OrderManagementService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<OrderListResponse> GetOrdersAsync(int page = 1, int pageSize = 10, OrderStatus? status = null, string? search = null)
        {
            var query = _context.Orders
                .Include(o => o.User)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                .AsQueryable();

            // Filter by status
            if (status.HasValue)
            {
                query = query.Where(o => o.Status == status.Value);
            }

            // Search by order number, customer name, or phone
            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(o => 
                    o.OrderNumber.Contains(search) ||
                    o.CustomerName.Contains(search) ||
                    o.CustomerPhone.Contains(search));
            }

            var totalCount = await query.CountAsync();

            var orders = await query
                .OrderByDescending(o => o.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var orderDtos = orders.Select(o => new OrderDto
            {
                Id = o.Id,
                OrderNumber = o.OrderNumber,
                UserId = o.UserId,
                CustomerName = o.CustomerName,
                CustomerPhone = o.CustomerPhone,
                CustomerAddress = o.CustomerAddress,
                Notes = o.Notes,
                SubTotal = o.SubTotal,
                ShippingFee = o.ShippingFee,
                TotalAmount = o.TotalAmount,
                Status = o.Status,
                PaymentMethod = o.PaymentMethod,
                IsPaid = o.IsPaid,
                PaidAt = o.PaidAt,
                CreatedAt = o.CreatedAt,
                UpdatedAt = o.UpdatedAt,
                User = new UserDto
                {
                    Id = o.User.Id,
                    Username = o.User.Username,
                    Email = o.User.Email,
                    FullName = o.User.FullName,
                    PhoneNumber = o.User.PhoneNumber,
                    Address = o.User.Address,
                    IsActive = o.User.IsActive,
                    IsAdmin = o.User.IsAdmin
                },
                OrderItems = o.OrderItems.Select(oi => new OrderItemDto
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
            }).ToList();

            return new OrderListResponse
            {
                Orders = orderDtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            };
        }

        public async Task<OrderDto?> GetOrderByIdAsync(int orderId)
        {
            var order = await _context.Orders
                .Include(o => o.User)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null)
                return null;

            return new OrderDto
            {
                Id = order.Id,
                OrderNumber = order.OrderNumber,
                UserId = order.UserId,
                CustomerName = order.CustomerName,
                CustomerPhone = order.CustomerPhone,
                CustomerAddress = order.CustomerAddress,
                Notes = order.Notes,
                SubTotal = order.SubTotal,
                ShippingFee = order.ShippingFee,
                TotalAmount = order.TotalAmount,
                Status = order.Status,
                PaymentMethod = order.PaymentMethod,
                IsPaid = order.IsPaid,
                PaidAt = order.PaidAt,
                CreatedAt = order.CreatedAt,
                UpdatedAt = order.UpdatedAt,
                User = new UserDto
                {
                    Id = order.User.Id,
                    Username = order.User.Username,
                    Email = order.User.Email,
                    FullName = order.User.FullName,
                    PhoneNumber = order.User.PhoneNumber,
                    Address = order.User.Address,
                    IsActive = order.User.IsActive,
                    IsAdmin = order.User.IsAdmin
                },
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

        public async Task<OrderDto> UpdateOrderStatusAsync(int orderId, UpdateOrderStatusRequest request)
        {
            var order = await _context.Orders
                .Include(o => o.User)
                .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null)
                throw new ArgumentException("Order not found");

            var previousStatus = order.Status;
            order.Status = request.Status;
            order.UpdatedAt = DateTime.UtcNow;

            if (!string.IsNullOrEmpty(request.Notes))
            {
                order.Notes = request.Notes;
            }

            // Update product inventory when order is delivered
            if (request.Status == OrderStatus.Delivered && previousStatus != OrderStatus.Delivered)
            {
                // For COD orders, mark as paid when delivered
                if (order.PaymentMethod == PaymentMethod.COD && !order.IsPaid)
                {
                    order.IsPaid = true;
                    order.PaidAt = DateTime.UtcNow;
                }
            }

            // Restore product inventory when order is cancelled
            if (request.Status == OrderStatus.Cancelled && previousStatus != OrderStatus.Cancelled)
            {
                // Restore stock based on payment method and current status
                bool shouldRestoreStock = false;
                
                if (order.PaymentMethod == PaymentMethod.COD)
                {
                    // For COD, restore stock if order was created (stock was already reduced)
                    shouldRestoreStock = true;
                }
                else if (order.PaymentMethod == PaymentMethod.VnPay || order.PaymentMethod == PaymentMethod.Momo)
                {
                    // For online payment, restore stock only if payment was successful (stock was reduced)
                    shouldRestoreStock = order.IsPaid;
                }

                if (shouldRestoreStock)
                {
                    foreach (var orderItem in order.OrderItems)
                    {
                        var product = await _context.Products.FindAsync(orderItem.ProductId);
                        if (product != null)
                        {
                            // Restore stock quantity
                            product.Stock += orderItem.Quantity;
                            product.UpdatedAt = DateTime.UtcNow;
                        }
                    }
                }
            }

            await _context.SaveChangesAsync();

            return new OrderDto
            {
                Id = order.Id,
                OrderNumber = order.OrderNumber,
                UserId = order.UserId,
                CustomerName = order.CustomerName,
                CustomerPhone = order.CustomerPhone,
                CustomerAddress = order.CustomerAddress,
                Notes = order.Notes,
                SubTotal = order.SubTotal,
                ShippingFee = order.ShippingFee,
                TotalAmount = order.TotalAmount,
                Status = order.Status,
                PaymentMethod = order.PaymentMethod,
                IsPaid = order.IsPaid,
                PaidAt = order.PaidAt,
                CreatedAt = order.CreatedAt,
                UpdatedAt = order.UpdatedAt,
                User = new UserDto
                {
                    Id = order.User.Id,
                    Username = order.User.Username,
                    Email = order.User.Email,
                    FullName = order.User.FullName,
                    PhoneNumber = order.User.PhoneNumber,
                    Address = order.User.Address,
                    IsActive = order.User.IsActive,
                    IsAdmin = order.User.IsAdmin
                },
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

        public async Task<OrderStatisticsDto> GetOrderStatisticsAsync()
        {
            var today = DateTime.UtcNow.Date;
            var thisMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);

            var totalOrders = await _context.Orders.CountAsync();
            var pendingOrders = await _context.Orders.CountAsync(o => o.Status == OrderStatus.Pending);
            var confirmedOrders = await _context.Orders.CountAsync(o => o.Status == OrderStatus.Confirmed);
            var processingOrders = await _context.Orders.CountAsync(o => o.Status == OrderStatus.Processing);
            var deliveredOrders = await _context.Orders.CountAsync(o => o.Status == OrderStatus.Delivered);
            var cancelledOrders = await _context.Orders.CountAsync(o => o.Status == OrderStatus.Cancelled);

            var totalRevenue = await _context.Orders
                .Where(o => ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .SumAsync(o => o.TotalAmount);

            var todayRevenue = await _context.Orders
                .Where(o => o.CreatedAt.Date == today && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .SumAsync(o => o.TotalAmount);

            var thisMonthRevenue = await _context.Orders
                .Where(o => o.CreatedAt >= thisMonth && 
                           ((o.PaymentMethod == PaymentMethod.COD && o.Status == OrderStatus.Delivered) ||
                            (o.PaymentMethod == PaymentMethod.VnPay && o.Status == OrderStatus.Confirmed) ||
                            (o.PaymentMethod == PaymentMethod.Momo && o.Status == OrderStatus.Confirmed)))
                .SumAsync(o => o.TotalAmount);

            return new OrderStatisticsDto
            {
                TotalOrders = totalOrders,
                PendingOrders = pendingOrders,
                ConfirmedOrders = confirmedOrders,
                ProcessingOrders = processingOrders,
                DeliveredOrders = deliveredOrders,
                CancelledOrders = cancelledOrders,
                TotalRevenue = totalRevenue,
                TodayRevenue = todayRevenue,
                ThisMonthRevenue = thisMonthRevenue
            };
        }

        public async Task<bool> DeleteOrderAsync(int orderId)
        {
            var order = await _context.Orders.FindAsync(orderId);
            if (order == null)
                return false;

            _context.Orders.Remove(order);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
