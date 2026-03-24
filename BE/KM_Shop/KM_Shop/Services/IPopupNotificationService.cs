using KM_Shop.Dtos;

namespace KM_Shop.Services
{
    public interface IPopupNotificationService
    {
        Task<List<PopupNotificationResponse>> GetPopupNotificationsAsync(bool? isActive = null);
        Task<PopupNotificationResponse?> GetPopupNotificationByIdAsync(int id);
        Task<PopupNotificationResponse> CreatePopupNotificationAsync(CreatePopupNotificationRequest request);
        Task<PopupNotificationResponse> UpdatePopupNotificationAsync(int id, UpdatePopupNotificationRequest request);
        Task<bool> DeletePopupNotificationAsync(int id);
        Task<bool> TogglePopupNotificationStatusAsync(int id);
        Task<PopupNotificationResponse?> GetActivePopupNotificationAsync();
    }
}


