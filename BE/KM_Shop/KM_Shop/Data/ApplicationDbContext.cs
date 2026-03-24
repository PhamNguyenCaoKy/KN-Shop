using Microsoft.EntityFrameworkCore;
using KM_Shop.Models;

namespace KM_Shop.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<Product> Products { get; set; }
        public DbSet<Order> Orders { get; set; }
        public DbSet<OrderItem> OrderItems { get; set; }
        public DbSet<Cart> Carts { get; set; }
        public DbSet<FAQ> FAQs { get; set; }
        public DbSet<FlashSale> FlashSales { get; set; }
        public DbSet<FlashSaleProduct> FlashSaleProducts { get; set; }
        public DbSet<Banner> Banners { get; set; }
        public DbSet<PopupNotification> PopupNotifications { get; set; }
        public DbSet<WishlistItem> WishlistItems { get; set; }
        public DbSet<ProductAttribute> ProductAttributes { get; set; }
        public DbSet<ProductConfiguration> ProductConfigurations { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Configure User relationships
            modelBuilder.Entity<User>()
                .HasMany(u => u.Orders)
                .WithOne(o => o.User)
                .HasForeignKey(o => o.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<User>()
                .HasMany(u => u.Carts)
                .WithOne(c => c.User)
                .HasForeignKey(c => c.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<User>()
                .HasMany(u => u.WishlistItems)
                .WithOne(w => w.User)
                .HasForeignKey(w => w.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Configure Category self-referencing relationship
            modelBuilder.Entity<Category>()
                .HasOne(c => c.Parent)
                .WithMany(c => c.Children)
                .HasForeignKey(c => c.ParentId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Category>()
                .HasMany(c => c.Products)
                .WithOne(p => p.Category)
                .HasForeignKey(p => p.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure Banner relationships
            modelBuilder.Entity<Banner>()
                .HasOne(b => b.Category)
                .WithMany()
                .HasForeignKey(b => b.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);

            // Configure Product relationships
            modelBuilder.Entity<Product>()
                .HasMany(p => p.OrderItems)
                .WithOne(oi => oi.Product)
                .HasForeignKey(oi => oi.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Product>()
                .HasMany(p => p.Carts)
                .WithOne(c => c.Product)
                .HasForeignKey(c => c.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Product>()
                .HasMany(p => p.WishlistItems)
                .WithOne(w => w.Product)
                .HasForeignKey(w => w.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Product>()
                .HasMany(p => p.Attributes)
                .WithOne(a => a.Product)
                .HasForeignKey(a => a.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Product>()
                .HasMany(p => p.Configurations)
                .WithOne(c => c.Product)
                .HasForeignKey(c => c.ProductId)
                .OnDelete(DeleteBehavior.Cascade);

            // Configure Order relationships
            modelBuilder.Entity<Order>()
                .HasMany(o => o.OrderItems)
                .WithOne(oi => oi.Order)
                .HasForeignKey(oi => oi.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            // Configure FlashSale relationships
            modelBuilder.Entity<FlashSale>()
                .HasMany(fs => fs.FlashSaleProducts)
                .WithOne(fsp => fsp.FlashSale)
                .HasForeignKey(fsp => fsp.FlashSaleId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Product>()
                .HasMany(p => p.FlashSaleProducts)
                .WithOne(fsp => fsp.Product)
                .HasForeignKey(fsp => fsp.ProductId)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure indexes for better performance
            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Username)
                .IsUnique();

            modelBuilder.Entity<Order>()
                .HasIndex(o => o.OrderNumber)
                .IsUnique();

            modelBuilder.Entity<Product>()
                .HasIndex(p => p.SKU);

            modelBuilder.Entity<Category>()
                .HasIndex(c => c.Name);

            modelBuilder.Entity<FlashSale>()
                .HasIndex(fs => new { fs.StartTime, fs.EndTime, fs.IsActive });

            modelBuilder.Entity<FlashSaleProduct>()
                .HasIndex(fsp => new { fsp.FlashSaleId, fsp.ProductId });

            modelBuilder.Entity<WishlistItem>()
                .HasIndex(w => new { w.UserId, w.ProductId })
                .IsUnique();

            // Configure decimal precision
            modelBuilder.Entity<Product>()
                .Property(p => p.Price)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Product>()
                .Property(p => p.SalePrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Order>()
                .Property(o => o.SubTotal)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Order>()
                .Property(o => o.ShippingFee)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Order>()
                .Property(o => o.TotalAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<OrderItem>()
                .Property(oi => oi.UnitPrice)
                .HasPrecision(18, 2);

            modelBuilder.Entity<OrderItem>()
                .Property(oi => oi.TotalPrice)
                .HasPrecision(18, 2);

            // Seed data for FAQ
            modelBuilder.Entity<FAQ>().HasData(
                new FAQ
                {
                    Id = 1,
                    Question = "Làm thế nào để đặt hàng?",
                    Answer = "Bạn có thể đặt hàng bằng cách: 1. Chọn sản phẩm muốn mua, 2. Thêm vào giỏ hàng, 3. Kiểm tra giỏ hàng và điền thông tin giao hàng, 4. Chọn phương thức thanh toán (COD, Momo, VnPay), 5. Xác nhận đơn hàng.",
                    SortOrder = 1,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new FAQ
                {
                    Id = 2,
                    Question = "Có những phương thức thanh toán nào?",
                    Answer = "Chúng tôi hỗ trợ 3 phương thức thanh toán: 1. COD (Thanh toán khi nhận hàng), 2. Momo, 3. VnPay.",
                    SortOrder = 2,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new FAQ
                {
                    Id = 3,
                    Question = "Thời gian giao hàng là bao lâu?",
                    Answer = "Thời gian giao hàng thường từ 1-3 ngày làm việc tùy thuộc vào khu vực giao hàng. Đối với các đơn hàng nội thành, thời gian giao hàng có thể nhanh hơn.",
                    SortOrder = 3,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new FAQ
                {
                    Id = 4,
                    Question = "Có thể hủy đơn hàng không?",
                    Answer = "Bạn có thể hủy đơn hàng trong vòng 30 phút sau khi đặt hàng hoặc trước khi đơn hàng được xác nhận. Sau khi đơn hàng đã được xác nhận, vui lòng liên hệ hotline để được hỗ trợ.",
                    SortOrder = 4,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new FAQ
                {
                    Id = 5,
                    Question = "Làm sao để theo dõi đơn hàng?",
                    Answer = "Bạn có thể theo dõi đơn hàng bằng cách đăng nhập vào tài khoản và vào mục 'Lịch sử đơn hàng' để xem trạng thái cập nhật mới nhất của đơn hàng.",
                    SortOrder = 5,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                }
            );
        }
    }
}
