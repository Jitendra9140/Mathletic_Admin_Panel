import api from "./axiosInstance";

// ============================================
// Configuration APIs
// ============================================

/**
 * Update notification configuration (max push per day)
 */
export const updateNotificationConfig = (maxPushNotificationsPerDay) => {
  console.log(maxPushNotificationsPerDay)
  return api.put("/notifications/config", {
    maxPushNotificationsPerDay,
  });
};

// ============================================
// Notification Management APIs
// ============================================

/**
 * Create a new notification
 * @param {Object} notificationData - Notification configuration
 * @param {boolean} isDraft - Whether to save as draft
 */
export const createNotification = (notificationData, isDraft = false) => {
  console.log(notificationData)
  // Format scheduled date and time properly
  let scheduledDate = null;
  let scheduledTime = null;

  if (
    notificationData.sendTiming === "schedule" &&
    notificationData.scheduleDate &&
    notificationData.scheduleTime
  ) {
    // Convert scheduleDate to YYYY-MM-DD format
    const dateObj = new Date(notificationData.scheduleDate);
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, "0");
    const day = String(dateObj.getDate()).padStart(2, "0");
    scheduledDate = `${year}-${month}-${day}`;

    // Convert scheduleTime to HH:mm:ss format
    const timeValue = notificationData.scheduleTime;
    const formattedTime =
      timeValue.length === 5 ? `${timeValue}:00` : timeValue;

    // Create full datetime string
    scheduledTime = `${scheduledDate}T${formattedTime}`;
  }

  // Format recurring config dates
  let recurringConfig = null;
  if (notificationData.isRecurring && notificationData.recurringConfig) {
    const formatDate = (date) => {
      if (!date) return null;
      const dateObj = new Date(date);
      const year = dateObj.getFullYear();
      const month = String(dateObj.getMonth() + 1).padStart(2, "0");
      const day = String(dateObj.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    recurringConfig = {
      frequency: notificationData.recurringConfig.frequency,
      startDate: formatDate(notificationData.recurringConfig.startDate),
      endDate: formatDate(notificationData.recurringConfig.endDate),
      lastPlayedDate: null,
      customInterval: notificationData.recurringConfig.customInterval || null,
    };
  }

  const payload = {
    type: notificationData.type,
    sendType: notificationData.sendTiming === "schedule" ? "scheduled" : "now",
    scheduledTime: scheduledTime,
    scheduledDate: scheduledDate,
    timezoneAware: notificationData.isTimezoneAware || false,
    isRecurring: notificationData.isRecurring || false,
    recurringConfig: recurringConfig,
    audience: {
      targetType: notificationData.audience.type,
      filters:
        notificationData.audience.type === "filtered"
          ? {
              userType: notificationData.audience.userTypes || [],
              userRating: parseRatingRanges(
                notificationData.audience.ratingRanges || []
              ),
              countries: notificationData.audience.countries || [],
              joiningDateRange:
                notificationData.audience.joiningDateRange &&
                notificationData.audience.joiningDateRange.start &&
                notificationData.audience.joiningDateRange.end
                  ? {
                      startDate:
                        notificationData.audience.joiningDateRange.start,
                      endDate: notificationData.audience.joiningDateRange.end,
                    }
                  : null,
            }
          : {},
    },
    message: {
      title: notificationData.message.title,
      body: notificationData.message.body,
      ctaLink: notificationData.message.ctaLink || null,
      imageUrl: notificationData.message.imageUrl || null,
      language: notificationData.message.language || "en",
    },
    status: isDraft ? "draft" : "scheduled",
  };

  console.log("API Payload being sent:", JSON.stringify(payload, null, 2));

  return api.post("/notifications", payload);
};


/**
 * Parse rating ranges from string format to min/max objects
 * Example: ["0-500", "500-1000"] => [{min: 0, max: 500}, {min: 500, max: 1000}]
 */
const parseRatingRanges = (ranges) => {
  return ranges.map((range) => {
    if (range.includes("+")) {
      const min = parseInt(range.replace("+", ""));
      return { min, max: 999999 };
    }
    const [min, max] = range.split("-").map(Number);
    return { min, max };
  });
};

/**
 * Send a scheduled notification immediately
 */
export const sendNotification = (notificationId) => {
  return api.post(`/notifications/${notificationId}/send`);
};

/**
 * Update an existing notification
 */
export const updateNotification = (notificationId, updateData) => {
  return api.put(`/notifications/${notificationId}`, updateData);
};

/**
 * Stop a scheduled/sending notification
 */
export const stopNotification = (notificationId) => {
  return api.post(`/notifications/${notificationId}/stop`);
};

/**
 * Retry failed notifications
 */
export const retryFailedNotifications = (notificationId) => {
  return api.post(`/notifications/${notificationId}/retry`);
};

// ============================================
// Analytics APIs
// ============================================

/**
 * Get overall notification analytics
 * @param {string} startDate - Optional start date filter (ISO format)
 * @param {string} endDate - Optional end date filter (ISO format)
 */
export const getOverallAnalytics = (startDate = null, endDate = null) => {
  const params = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  return api.get("/analytics/overall", { params });
};

/**
 * Get analytics for a specific notification
 */
export const getNotificationAnalytics = (notificationId) => {
  return api.get(`/notifications/${notificationId}/analytics`);
};

// ============================================
// History & Logs APIs
// ============================================

/**
 * Get notification history with pagination and filtering
 * @param {string} status - Optional status filter (draft, scheduled, completed, etc.)
 * @param {number} page - Page number (default: 1)
 * @param {number} limit - Items per page (default: 20)
 */
export const getNotificationHistory = (status = null, page = 1, limit = 20) => {
  const params = { page, limit };
  if (status) params.status = status;

  return api.get("/notifications/history", { params });
};

/**
 * Get delivery logs for a specific notification
 * @param {string} notificationId - Notification ID
 * @param {string} status - Optional status filter
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 */
export const getDeliveryLogs = (
  notificationId,
  status = null,
  page = 1,
  limit = 50
) => {
  const params = { page, limit };
  if (status) params.status = status;

  return api.get(`/notifications/${notificationId}/logs`, {
    params,
  });
};

// ============================================
// Tracking APIs
// ============================================

/**
 * Track when a user opens a notification
 * (This would typically be called from the mobile app)
 */
export const trackNotificationOpen = (notificationId, userId) => {
  return api.post("/notifications/track/open", {
    notificationId,
    userId,
  });
};

// ============================================
// Helper Functions
// ============================================

/**
 * Get count of eligible users for audience filters (preview)
 * This calculates based on frontend filters before sending
 */
export const getTargetedUserCount = async (audienceConfig) => {
  try {
    // You can implement this by creating the notification as draft
    // and checking the targetedUsers count, or create a separate endpoint
    const response = await createNotification(
      {
        type: "push",
        sendTiming: "now",
        audience: audienceConfig,
        message: {
          title: "Preview",
          body: "Preview",
          language: "en",
        },
      },
      true
    );

    return response.data.data.targetedUsers;
  } catch (error) {
    console.error("Error getting targeted user count:", error);
    return 0;
  }
};
