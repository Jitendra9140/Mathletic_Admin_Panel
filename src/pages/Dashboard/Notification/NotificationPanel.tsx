import React, { useState } from "react";
import { BarChart3, History, Send } from "lucide-react";
import PageBreadcrumb from "../../../components/common/PageBreadcrumb";
import PageMeta from "../../../components/common/PageMeta";
import NotificationCreate from "./NotificationCreate";
import NotificationAnalytics from "./NotificationAnalytics";
import NotificationHistory from "./NotificationHistory";
import {
  createNotification,
  updateNotificationConfig,
} from "../../../api/notification.api.js";

export default function NotificationPanel() {
  const [activeTab, setActiveTab] = useState<
    "create" | "analytics" | "history"
  >("create");
  const [maxPushPerDay, setMaxPushPerDay] = useState<number>("");
  const [loading, setLoading] = useState(false);

  const [notificationConfig, setNotificationConfig] = useState({
    type: "push",
    sendTiming: "now",
    scheduleDate: "",
    scheduleTime: "",
    isTimezoneAware: false,
    isRecurring: false,
    recurringConfig: {
      time: "",
      frequency: "daily",
      startDate: "",
      endDate: "",
      isTimezoneAware: false,
      lastPlayedDate: "",
    },
    audience: {
      type: "all",
      userTypes: [] as string[],
      ratingRanges: [] as string[],
      countries: [] as string[],
      joiningDateRange: { start: "", end: "" },
    },
    message: {
      title: "",
      body: "",
      cta: "",
      image: "",
      language: "en",
    },
  });

  function calculateTargetedUsers(audience: {
    type: string;
    userTypes: string[];
    ratingRanges: string[];
    countries: string[];
  }) {
    if (audience.type === "all") return 45000;
    let count = 45000;
    if (audience.userTypes.length > 0) count *= 0.7;
    if (audience.ratingRanges.length > 0) count *= 0.5;
    if (audience.countries.length > 0) count *= 0.6;
    return Math.floor(count);
  }

  const targetedUsers = calculateTargetedUsers(notificationConfig.audience);

  const handleSubmit = async (isDraft = false) => {
    try {
      setLoading(true);

      // Validation for scheduled notifications
      if (notificationConfig.sendTiming === "schedule") {
        if (
          !notificationConfig.scheduleDate ||
          !notificationConfig.scheduleTime
        ) {
          alert("Please select both date and time for scheduled notification");
          setLoading(false);
          return;
        }
      }

      // The API file will handle all the date/time formatting
      // Just pass the notificationConfig as-is
      const response = await createNotification(notificationConfig, isDraft);

      if (response?.data?.success) {
        alert(
          `Notification ${isDraft ? "saved as draft" : "created"} successfully!`
        );

        // Reset form
        setNotificationConfig({
          type: "push",
          sendTiming: "now",
          scheduleDate: "",
          scheduleTime: "",
          isTimezoneAware: false,
          isRecurring: false,
          recurringConfig: {
            time: "",
            frequency: "daily",
            startDate: "",
            endDate: "",
            isTimezoneAware: false,
            lastPlayedDate: "",
          },
          audience: {
            type: "all",
            userTypes: [],
            ratingRanges: [],
            countries: [],
            joiningDateRange: { start: "", end: "" },
          },
          message: {
            title: "",
            body: "",
            cta: "",
            image: "",
            language: "en",
          },
        });
      }
    } catch (error: any) {
      console.error("Error submitting notification:", error);
      alert(
        error?.response?.data?.message ||
          error.message ||
          "Failed to submit notification"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStopNotification = (id: string) => {
    console.log("Stop notification:", id);
  };

  const handleRetryNotification = (id: string) => {
    console.log("Retry notification:", id);
  };

  const handleViewNotification = (id: string) => {
    console.log("View notification:", id);
  };

  const handleEditNotification = (id: string) => {
    console.log("Edit notification:", id);
  };
  const handleUpdateConfig = async () => {
    try {
      if (!maxPushPerDay || Number(maxPushPerDay) <= 0) {
        alert("Please enter a valid number");
        return;
      }

      await updateNotificationConfig(Number(maxPushPerDay));

      alert("Max push notification limit updated successfully");
    } catch (error: any) {
      console.error("Update config failed", error);
      alert(
        error?.response?.data?.message || "Failed to update notification config"
      );
    }
  };

  const tabButton = (
    id: "create" | "analytics" | "history",
    label: string,
    Icon: React.ElementType
  ) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
        activeTab === id
          ? "bg-brand-50 text-brand-600 ring-1 ring-brand-200 dark:bg-brand-500/[0.12] dark:text-brand-400"
          : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-white/[0.03]"
      }`}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );

  return (
    <div>
      <PageMeta
        title="Notifications"
        description="Create, schedule, analyze, and manage notifications"
      />
      <PageBreadcrumb pageTitle="Notifications" />

      <div className="mb-6 flex items-center gap-2">
        {tabButton("create", "Create", Send)}
        {tabButton("analytics", "Analytics", BarChart3)}
        {tabButton("history", "History", History)}
      </div>

      {loading && (
        <div className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
          Loading...
        </div>
      )}

      {activeTab === "create" && (
        <NotificationCreate
          maxPushPerDay={maxPushPerDay}
          setMaxPushPerDay={setMaxPushPerDay}
          notificationConfig={notificationConfig}
          setNotificationConfig={setNotificationConfig}
          targetedUsers={targetedUsers}
          handleSubmit={handleSubmit}
          handleUpdateConfig={handleUpdateConfig}
          loading={loading}
        />
      )}

      {activeTab === "analytics" && <NotificationAnalytics />}

      {activeTab === "history" && (
        <NotificationHistory
          onStop={handleStopNotification}
          onRetry={handleRetryNotification}
          onView={handleViewNotification}
          onEdit={handleEditNotification}
        />
      )}
    </div>
  );
}
