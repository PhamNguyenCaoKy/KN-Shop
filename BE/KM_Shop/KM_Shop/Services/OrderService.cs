using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;
using KM_Shop.Services.VnPay;
using System.Text.Json;

namespace KM_Shop.Services
{
    public class OrderService : IOrderService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICartService _cartService;
        private readonly IVnPayService _vnPayService;
        private readonly IFlashSaleService _flashSaleService;

        public OrderService(ApplicationDbContext context, ICartService cartService, IVnPayService vnPayService, IFlashSaleService flashSaleService)
        {
            _context = context;
            _cartService = cartService;
            _vnPayService = vnPayService;
            _flashSaleService = flashSaleService;
        }

        private async Task<T> ExecuteWithRetryAsync<T>(Func<Task<T>> operation, int maxRetries = 3)
        {
            int retryCount = 0;
            while (true)
            {
                try
                {
                    return await operation();
                }
                catch (DbUpdateConcurrencyException ex)
                {
                    retryCount++;
                    if (retryCount >= maxRetries)
                    {
                        throw new InvalidOperationException("Sản phẩm đã được cập nhật bởi người dùng khác. Vui lòng thử lại.", ex);
                    }

                    foreach (var entry in ex.Entries)
                    {
                        if (entry.Entity is Product product)
                        {
                            await entry.ReloadAsync();
                        }
                        else if (entry.Entity is FlashSaleProduct flashSaleProduct)
                        {
                            await entry.ReloadAsync();
                        }
                    }

                    int delayMs = (int)Math.Pow(2, retryCount) * 100;
                    await Task.Delay(delayMs);
                }
            }
        }

        public async Task<OrderSummaryDto> CreateOrderAsync(int userId, CheckoutRequest request)
        {
            using var transaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted);
            try
            {
                // Get user's cart
                var cart = await _cartService.GetUserCartAsync(userId);
                if (!cart.Items.Any())
                {
                    throw new InvalidOperationException("Cart is empty");
                }

                // Check stock availability for all items in cart
                foreach (var cartItem in cart.Items)
                {
                    var product = await _context.Products.FindAsync(cartItem.ProductId);
                    if (product == null)
                    {
                        throw new ArgumentException($"Sản phẩm không tồn tại: {cartItem.Product?.Name}");
                    }
                    
                    if (cartItem.Quantity > product.Stock)
                    {
                        throw new ArgumentException($"Không đủ hàng trong kho cho sản phẩm '{product.Name}'. Số lượng có sẵn: {product.Stock}");
                    }
                }
                Console.WriteLine("userid:"+userId);
                // Get user info
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    throw new ArgumentException("User not found");
                }

                // Generate order number
                var orderNumber = $"ORD{DateTime.UtcNow:yyyyMMddHHmmss}{userId:D4}";

                // Create order
                var order = new Order
                {
                    OrderNumber = orderNumber,
                    UserId = userId,
                    CustomerName = request.CustomerName,
                    CustomerPhone = request.CustomerPhone,
                    CustomerAddress = request.CustomerAddress,
                    Notes = request.Notes,
                    SubTotal = cart.TotalAmount,
                    ShippingFee = request.ShippingFee,
                    TotalAmount = cart.TotalAmount + request.ShippingFee,
                    Status = OrderStatus.Pending,
                    PaymentMethod = request.PaymentMethod,
                    IsPaid = request.PaymentMethod != PaymentMethod.COD,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Orders.Add(order);
                await _context.SaveChangesAsync();
                
                // Log after save
                Console.WriteLine($"[CreateOrderAsync] Order created with Id: {order.Id}, UserId: {order.UserId}, OrderNumber: {order.OrderNumber}");

                // Create order items from cart
                foreach (var cartItem in cart.Items)
                {
                    var flashSalePrice = await _flashSaleService.GetActiveFlashSalePriceAsync(cartItem.ProductId);
                    var unitPrice = flashSalePrice ?? cartItem.Product?.SalePrice ?? cartItem.Product?.Price ?? 0;
                    
                    Console.WriteLine($"[CreateOrderAsync] OrderItem - ProductId: {cartItem.ProductId}, FlashSalePrice: {flashSalePrice}, SalePrice: {cartItem.Product?.SalePrice}, Price: {cartItem.Product?.Price}, UnitPrice: {unitPrice}");

                    var orderItem = new OrderItem
                    {
                        OrderId = order.Id,
                        ProductId = cartItem.ProductId,
                        ProductName = cartItem.Product?.Name ?? "",
                        ProductImage = cartItem.Product?.ImageUrl,
                        SelectedAttributes = cartItem.SelectedAttributes,
                        UnitPrice = unitPrice,
                        Quantity = cartItem.Quantity,
                        TotalPrice = cartItem.Quantity * unitPrice
                    };

                    _context.OrderItems.Add(orderItem);
                }

                await _context.SaveChangesAsync();

                // For COD orders, reduce stock immediately
                if (request.PaymentMethod == PaymentMethod.COD)
                {
                    await ExecuteWithRetryAsync(async () =>
                    {
                        foreach (var cartItem in cart.Items)
                        {
                            var isFlashSale = await _flashSaleService.DecrementFlashSaleStockAsync(cartItem.ProductId, cartItem.Quantity);

                            if (!isFlashSale)
                            {
                                var product = await _context.Products.FindAsync(cartItem.ProductId);
                                if (product != null)
                                {
                                    if (product.Stock < cartItem.Quantity)
                                    {
                                        throw new InvalidOperationException($"Không đủ hàng trong kho cho sản phẩm '{product.Name}'");
                                    }

                                    product.Stock -= cartItem.Quantity;
                                    product.UpdatedAt = DateTime.UtcNow;
                                }
                            }
                        }
                        await _context.SaveChangesAsync();
                        return true;
                    });
                }

                // Clear cart
                await _cartService.ClearCartAsync(userId);

                await transaction.CommitAsync();

                // Return order summary
                return new OrderSummaryDto
                {
                    OrderId = order.Id,
                    OrderNumber = order.OrderNumber,
                    SubTotal = order.SubTotal,
                    ShippingFee = order.ShippingFee,
                    TotalAmount = order.TotalAmount,
                    Status = order.Status,
                    PaymentMethod = order.PaymentMethod,
                    IsPaid = order.IsPaid,
                    CreatedAt = order.CreatedAt,
                    
                    OrderItems = cart.Items.Select(c => new OrderItemDto
                    {
                        Id = 0, // Will be set after order items are created
                        OrderId = order.Id,
                        ProductId = c.ProductId,
                        ProductName = c.Product?.Name ?? "",
                        ProductImage = c.Product?.ImageUrl,
                        SelectedAttributes = c.SelectedAttributes,
                        UnitPrice = c.Product?.SalePrice ?? c.Product?.Price ?? 0,
                        Quantity = c.Quantity,
                        TotalPrice = c.Quantity * (c.Product?.SalePrice ?? c.Product?.Price ?? 0),
                        Product = c.Product
                    }).ToList()
                };
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<OrderSummaryDto> CreateBuyNowOrderAsync(int userId, BuyNowCheckoutRequest request)
        {
            using var transaction = await _context.Database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted);
            try
            {
                // Validate items
                if (!request.Items.Any())
                {
                    throw new InvalidOperationException("Items list is empty");
                }

                // Check stock availability and get products
                var products = new List<Product>();
                var totalAmount = 0m;

                foreach (var item in request.Items)
                {
                    var product = await _context.Products.FindAsync(item.ProductId);
                    if (product == null)
                    {
                        throw new ArgumentException($"Sản phẩm không tồn tại: ID {item.ProductId}");
                    }

                    if (!product.IsActive)
                    {
                        throw new ArgumentException($"Sản phẩm '{product.Name}' không còn hoạt động");
                    }

                    if (item.Quantity > product.Stock)
                    {
                        throw new ArgumentException($"Không đủ hàng trong kho cho sản phẩm '{product.Name}'. Số lượng có sẵn: {product.Stock}");
                    }

                    products.Add(product);
                    totalAmount += item.Quantity * (product.SalePrice ?? product.Price);
                }
                Console.WriteLine("userid:"+userId);
                // Get user info
                var user = await _context.Users.FindAsync(userId);
                if (user == null)
                {
                    throw new ArgumentException("User not found");
                }

                // Generate order number
                var orderNumber = $"ORD{DateTime.UtcNow:yyyyMMddHHmmss}{userId:D4}";

                // Log for debugging
                Console.WriteLine($"[CreateBuyNowOrderAsync] Creating order for UserId: {userId}, OrderNumber: {orderNumber}");

                // Create order
                var order = new Order
                {
                    OrderNumber = orderNumber,
                    UserId = userId,
                    CustomerName = request.CustomerName,
                    CustomerPhone = request.CustomerPhone,
                    CustomerAddress = request.CustomerAddress,
                    Notes = request.Notes,
                    SubTotal = totalAmount,
                    ShippingFee = request.ShippingFee,
                    TotalAmount = totalAmount + request.ShippingFee,
                    Status = OrderStatus.Pending,
                    PaymentMethod = request.PaymentMethod,
                    IsPaid = request.PaymentMethod != PaymentMethod.COD,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Orders.Add(order);
                await _context.SaveChangesAsync();
                
                // Log after save
                Console.WriteLine($"[CreateBuyNowOrderAsync] Order created with Id: {order.Id}, UserId: {order.UserId}, OrderNumber: {order.OrderNumber}");

                // Create order items
                var orderItems = new List<OrderItemDto>();
                foreach (var item in request.Items)
                {
                    var product = products.First(p => p.Id == item.ProductId);
                    var flashSalePrice = await _flashSaleService.GetActiveFlashSalePriceAsync(item.ProductId);
                    var unitPrice = flashSalePrice ?? product.SalePrice ?? product.Price;
                    
                    Console.WriteLine($"[CreateBuyNowOrderAsync] OrderItem - ProductId: {product.Id}, FlashSalePrice: {flashSalePrice}, SalePrice: {product.SalePrice}, Price: {product.Price}, UnitPrice: {unitPrice}");

                    var orderItem = new OrderItem
                    {
                        OrderId = order.Id,
                        ProductId = item.ProductId,
                        ProductName = product.Name,
                        ProductImage = product.ImageUrl,
                        SelectedAttributes = item.SelectedAttributes,
                        UnitPrice = unitPrice,
                        Quantity = item.Quantity,
                        TotalPrice = item.Quantity * unitPrice
                    };

                    _context.OrderItems.Add(orderItem);

                    orderItems.Add(new OrderItemDto
                    {
                        Id = 0,
                        OrderId = order.Id,
                        ProductId = item.ProductId,
                        ProductName = product.Name,
                        ProductImage = product.ImageUrl,
                        SelectedAttributes = item.SelectedAttributes,
                        UnitPrice = unitPrice,
                        Quantity = item.Quantity,
                        TotalPrice = item.Quantity * unitPrice,
                        Product = new ProductDto
                        {
                            Id = product.Id,
                            Name = product.Name,
                            Description = product.Description,
                            Price = product.Price,
                            SalePrice = product.SalePrice,
                            SKU = product.SKU,
                            Stock = product.Stock,
                            ImageUrl = product.ImageUrl,
                            IsActive = product.IsActive,
                            CategoryId = product.CategoryId
                        }
                    });
                }

                await _context.SaveChangesAsync();

                // For COD orders, reduce stock immediately
                if (request.PaymentMethod == PaymentMethod.COD)
                {
                    await ExecuteWithRetryAsync(async () =>
                    {
                        foreach (var item in request.Items)
                        {
                            var isFlashSale = await _flashSaleService.DecrementFlashSaleStockAsync(item.ProductId, item.Quantity);

                            if (!isFlashSale)
                            {
                                var product = products.First(p => p.Id == item.ProductId);
                                if (product.Stock < item.Quantity)
                                {
                                    throw new InvalidOperationException($"Không đủ hàng trong kho cho sản phẩm '{product.Name}'");
                                }

                                product.Stock -= item.Quantity;
                                product.UpdatedAt = DateTime.UtcNow;
                            }
                        }
                        await _context.SaveChangesAsync();
                        return true;
                    });
                }

                await transaction.CommitAsync();

                return new OrderSummaryDto
                {
                    OrderId = order.Id,
                    OrderNumber = order.OrderNumber,
                    SubTotal = order.SubTotal,
                    ShippingFee = order.ShippingFee,
                    TotalAmount = order.TotalAmount,
                    Status = order.Status,
                    PaymentMethod = order.PaymentMethod,
                    IsPaid = order.IsPaid,
                    CreatedAt = order.CreatedAt,
                    OrderItems = orderItems
                };
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<string> CreateVnPayPaymentUrlAsync(int orderId, HttpContext context)
        {
            var order = await _context.Orders.FindAsync(orderId);
            if (order == null)
                throw new ArgumentException("Order not found");

            var paymentInfo = new PaymentInformationDto
            {
                OrderType = "other",
                Amount = (double)order.TotalAmount,
                OrderDescription = $"OrderID:{orderId}|Thanh toan don hang {order.OrderNumber}",
                Name = order.CustomerName,
                Phone = order.CustomerPhone,
                Address = order.CustomerAddress,
                VoucherCode = ""
            };
            Console.WriteLine("json: " + JsonSerializer.Serialize(paymentInfo));
            var paymentUrl = _vnPayService.CreatePaymentUrl(paymentInfo, context, orderId);
            Console.WriteLine("paymentUrl: " + paymentUrl);
            return paymentUrl;
        }
    
        public async Task<PaymentResponseDto> ProcessVnPayCallbackAsync(IQueryCollection collections)
        {
            var response = _vnPayService.PaymentExecute(collections);
            
            if (response.Success)
            {
                Console.WriteLine("response.OrderDescription: " + response.OrderDescription);

                // Tách Order ID từ OrderDescription
                var orderId = response.OrderId;
                Console.WriteLine("orderId: " + orderId);
                await UpdateOrderPaymentStatusAsync(int.Parse(orderId), true, response.TransactionId);
            }

            return response;
        }

        private int? ExtractOrderIdFromOrderDescription(string orderDescription)
        {
            if (string.IsNullOrEmpty(orderDescription))
                return null;

            // Tìm pattern "OrderID:123|" trong OrderDescription
            var match = System.Text.RegularExpressions.Regex.Match(orderDescription, @"OrderID:(\d+)\|");
            if (match.Success && int.TryParse(match.Groups[1].Value, out var orderId))
            {
                return orderId;
            }

            return null;
        }

        public async Task<bool> UpdateOrderPaymentStatusAsync(int orderId, bool isPaid, string? transactionId = null)
        {
            var order = await _context.Orders
                .Include(o => o.OrderItems)
                .FirstOrDefaultAsync(o => o.Id == orderId);
            
            if (order == null)
                return false;

            order.IsPaid = isPaid;
            if (isPaid)
            {
                order.PaidAt = DateTime.UtcNow;
                order.Status = OrderStatus.Confirmed;

                // For VnPay and Momo orders, reduce stock when payment is successful
                if (order.PaymentMethod == PaymentMethod.VnPay || order.PaymentMethod == PaymentMethod.Momo)
                {
                    await ExecuteWithRetryAsync(async () =>
                    {
                        foreach (var orderItem in order.OrderItems)
                        {
                            var isFlashSale = await _flashSaleService.DecrementFlashSaleStockAsync(orderItem.ProductId, orderItem.Quantity);

                            if (!isFlashSale)
                            {
                                var product = await _context.Products.FindAsync(orderItem.ProductId);
                                if (product != null)
                                {
                                    if (product.Stock < orderItem.Quantity)
                                    {
                                        throw new InvalidOperationException($"Không đủ hàng trong kho cho sản phẩm '{product.Name}'");
                                    }

                                    product.Stock -= orderItem.Quantity;
                                    product.UpdatedAt = DateTime.UtcNow;
                                }
                            }
                        }
                        await _context.SaveChangesAsync();
                        return true;
                    });
                }
            }

            if (!isPaid || order.PaymentMethod == PaymentMethod.COD)
            {
                order.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }

            return true;
        }
    }
}
