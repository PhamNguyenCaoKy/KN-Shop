using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class UserManagementService : IUserManagementService
    {
        private readonly ApplicationDbContext _context;

        public UserManagementService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<UserListResponse> GetUsersAsync(int page = 1, int pageSize = 10, bool? isActive = null, bool? isAdmin = null, string? search = null)
        {
            var query = _context.Users.AsQueryable();

            // Filter by active status
            if (isActive.HasValue)
            {
                query = query.Where(u => u.IsActive == isActive.Value);
            }

            // Filter by admin status
            if (isAdmin.HasValue)
            {
                query = query.Where(u => u.IsAdmin == isAdmin.Value);
            }

            // Search by username, email, or full name
            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(u => 
                    u.Username.Contains(search) ||
                    u.Email.Contains(search) ||
                    (u.FullName != null && u.FullName.Contains(search)));
            }

            var totalCount = await query.CountAsync();

            var users = await query
                .OrderByDescending(u => u.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var userDtos = new List<UserManagementDto>();

            foreach (var user in users)
            {
                var totalOrders = await _context.Orders.CountAsync(o => o.UserId == user.Id);
                var totalSpent = await _context.Orders
                    .Where(o => o.UserId == user.Id && o.Status == OrderStatus.Delivered)
                    .SumAsync(o => o.TotalAmount);

                userDtos.Add(new UserManagementDto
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
                    UpdatedAt = user.UpdatedAt,
                    TotalOrders = totalOrders,
                    TotalSpent = totalSpent
                });
            }

            return new UserListResponse
            {
                Users = userDtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            };
        }

        public async Task<UserManagementDto?> GetUserByIdAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                return null;

            var totalOrders = await _context.Orders.CountAsync(o => o.UserId == user.Id);
            var totalSpent = await _context.Orders
                .Where(o => o.UserId == user.Id && o.Status == OrderStatus.Delivered)
                .SumAsync(o => o.TotalAmount);

            return new UserManagementDto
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
                UpdatedAt = user.UpdatedAt,
                TotalOrders = totalOrders,
                TotalSpent = totalSpent
            };
        }

        public async Task<UserManagementDto> UpdateUserStatusAsync(int userId, UpdateUserStatusRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new ArgumentException("User not found");

            user.IsActive = request.IsActive;
            user.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            var totalOrders = await _context.Orders.CountAsync(o => o.UserId == user.Id);
            var totalSpent = await _context.Orders
                .Where(o => o.UserId == user.Id && o.Status == OrderStatus.Delivered)
                .SumAsync(o => o.TotalAmount);

            return new UserManagementDto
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
                UpdatedAt = user.UpdatedAt,
                TotalOrders = totalOrders,
                TotalSpent = totalSpent
            };
        }

        public async Task<UserManagementDto> UpdateUserRoleAsync(int userId, UpdateUserRoleRequest request)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                throw new ArgumentException("User not found");

            user.IsAdmin = request.IsAdmin;
            user.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            var totalOrders = await _context.Orders.CountAsync(o => o.UserId == user.Id);
            var totalSpent = await _context.Orders
                .Where(o => o.UserId == user.Id && o.Status == OrderStatus.Delivered)
                .SumAsync(o => o.TotalAmount);

            return new UserManagementDto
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
                UpdatedAt = user.UpdatedAt,
                TotalOrders = totalOrders,
                TotalSpent = totalSpent
            };
        }

        public async Task<UserStatisticsDto> GetUserStatisticsAsync()
        {
            var today = DateTime.UtcNow.Date;
            var thisMonth = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);

            var totalUsers = await _context.Users.CountAsync();
            var activeUsers = await _context.Users.CountAsync(u => u.IsActive);
            var inactiveUsers = await _context.Users.CountAsync(u => !u.IsActive);
            var adminUsers = await _context.Users.CountAsync(u => u.IsAdmin);
            var regularUsers = await _context.Users.CountAsync(u => !u.IsAdmin);
            var newUsersToday = await _context.Users.CountAsync(u => u.CreatedAt.Date == today);
            var newUsersThisMonth = await _context.Users.CountAsync(u => u.CreatedAt >= thisMonth);

            return new UserStatisticsDto
            {
                TotalUsers = totalUsers,
                ActiveUsers = activeUsers,
                InactiveUsers = inactiveUsers,
                AdminUsers = adminUsers,
                RegularUsers = regularUsers,
                NewUsersToday = newUsersToday,
                NewUsersThisMonth = newUsersThisMonth
            };
        }

        public async Task<bool> DeleteUserAsync(int userId)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
                return false;

            // Check if user has orders
            var hasOrders = await _context.Orders.AnyAsync(o => o.UserId == userId);
            if (hasOrders)
            {
                throw new InvalidOperationException("Cannot delete user with existing orders");
            }

            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
