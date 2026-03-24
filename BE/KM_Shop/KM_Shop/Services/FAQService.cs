using Microsoft.EntityFrameworkCore;
using KM_Shop.Data;
using KM_Shop.Dtos;
using KM_Shop.Models;

namespace KM_Shop.Services
{
    public class FAQService : IFAQService
    {
        private readonly ApplicationDbContext _context;

        public FAQService(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<FAQListResponse> GetFAQsAsync(int page = 1, int pageSize = 10, string? search = null, bool? isActive = null)
        {
            var query = _context.FAQs.AsQueryable();

            if (!string.IsNullOrEmpty(search))
            {
                query = query.Where(f => f.Question.Contains(search) || f.Answer.Contains(search));
            }

            if (isActive.HasValue)
            {
                query = query.Where(f => f.IsActive == isActive.Value);
            }

            var totalCount = await query.CountAsync();

            var faqs = await query
                .OrderBy(f => f.SortOrder)
                .ThenBy(f => f.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            var faqDtos = faqs.Select(f => new FAQDto
            {
                Id = f.Id,
                Question = f.Question,
                Answer = f.Answer,
                SortOrder = f.SortOrder,
                IsActive = f.IsActive,
                CreatedAt = f.CreatedAt,
                UpdatedAt = f.UpdatedAt
            }).ToList();

            return new FAQListResponse
            {
                FAQs = faqDtos,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                TotalPages = (int)Math.Ceiling((double)totalCount / pageSize)
            };
        }

        public async Task<FAQDto?> GetFAQByIdAsync(int id)
        {
            var faq = await _context.FAQs.FindAsync(id);
            if (faq == null)
                return null;

            return new FAQDto
            {
                Id = faq.Id,
                Question = faq.Question,
                Answer = faq.Answer,
                SortOrder = faq.SortOrder,
                IsActive = faq.IsActive,
                CreatedAt = faq.CreatedAt,
                UpdatedAt = faq.UpdatedAt
            };
        }

        public async Task<FAQDto> CreateFAQAsync(CreateFAQRequest request)
        {
            var faq = new FAQ
            {
                Question = request.Question,
                Answer = request.Answer,
                SortOrder = request.SortOrder,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.FAQs.Add(faq);
            await _context.SaveChangesAsync();

            return new FAQDto
            {
                Id = faq.Id,
                Question = faq.Question,
                Answer = faq.Answer,
                SortOrder = faq.SortOrder,
                IsActive = faq.IsActive,
                CreatedAt = faq.CreatedAt,
                UpdatedAt = faq.UpdatedAt
            };
        }

        public async Task<FAQDto> UpdateFAQAsync(int id, UpdateFAQRequest request)
        {
            var faq = await _context.FAQs.FindAsync(id);
            if (faq == null)
                throw new ArgumentException("FAQ not found");

            faq.Question = request.Question;
            faq.Answer = request.Answer;
            faq.SortOrder = request.SortOrder;
            faq.IsActive = request.IsActive;
            faq.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return new FAQDto
            {
                Id = faq.Id,
                Question = faq.Question,
                Answer = faq.Answer,
                SortOrder = faq.SortOrder,
                IsActive = faq.IsActive,
                CreatedAt = faq.CreatedAt,
                UpdatedAt = faq.UpdatedAt
            };
        }

        public async Task<bool> DeleteFAQAsync(int id)
        {
            var faq = await _context.FAQs.FindAsync(id);
            if (faq == null)
                return false;

            _context.FAQs.Remove(faq);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<bool> ToggleFAQStatusAsync(int id)
        {
            var faq = await _context.FAQs.FindAsync(id);
            if (faq == null)
                return false;

            faq.IsActive = !faq.IsActive;
            faq.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<List<FAQDto>> GetActiveFAQsAsync()
        {
            var faqs = await _context.FAQs
                .Where(f => f.IsActive)
                .OrderBy(f => f.SortOrder)
                .ThenBy(f => f.CreatedAt)
                .ToListAsync();

            return faqs.Select(f => new FAQDto
            {
                Id = f.Id,
                Question = f.Question,
                Answer = f.Answer,
                SortOrder = f.SortOrder,
                IsActive = f.IsActive,
                CreatedAt = f.CreatedAt,
                UpdatedAt = f.UpdatedAt
            }).ToList();
        }
    }
}
