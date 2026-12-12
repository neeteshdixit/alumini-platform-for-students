import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useToast } from "../components/common/ToastProvider";
import { getValidAuthUser, isAccessTokenExpiringSoon, refreshAccessToken } from "../utils/authSession";

const RealtimeContext = createContext({
  unreadNotifications: 0,
  unreadMessages: 0,
  setUnreadNotifications: () => {},
  setUnreadMessages: () => {},
  refreshCounts: () => {},
  subscribeEvent: () => () => {},
});

export function RealtimeProvider({ children }) {
  const { showToast } = useToast();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const listenersRef = useRef({
    notification: new Set(),
    "feed-update": new Set(),
    "network-update": new Set(),
    "message-update": new Set(),
  });

  const emitLocal = useCallback((eventName, payload) => {
    const set = listenersRef.current[eventName];
    if (set) {
      set.forEach((cb) => {
        try {
          cb(payload);
        } catch (err) {}
      });
    }
  }, []);

  const subscribeEvent = useCallback((eventName, callback) => {
    if (!listenersRef.current[eventName]) {
      listenersRef.current[eventName] = new Set();
    }
    listenersRef.current[eventName].add(callback);
    return () => {
      listenersRef.current[eventName]?.delete(callback);
    };
  }, []);

  const refreshCounts = useCallback(async () => {
    const user = getValidAuthUser();
    if (!user?.id) return;
    try {
      const [notifRes, msgRes] = await Promise.all([
        fetch(`http://localhost:8080/api/notifications/unread-count?userId=${user.id}`),
        fetch(`http://localhost:8080/api/messages/unread-count?userId=${user.id}`),
      ]);
      const notifData = await notifRes.json();
      const msgData = await msgRes.json();
      if (notifRes.ok && notifData.success) setUnreadNotifications(Number(notifData.data || 0));
      if (msgRes.ok && msgData.success) setUnreadMessages(Number(msgData.data || 0));
    } catch (err) {}
  }, []);

  useEffect(() => {
    const user = getValidAuthUser();
    if (!user?.id) return;

    refreshCounts();

    // SSE Real-time Stream + 15s polling fallback
    let eventSource = null;
    try {
      eventSource = new EventSource(`http://localhost:8080/api/realtime/stream?userId=${user.id}`);

      eventSource.addEventListener("notification", (event) => {
        try {
          const data = JSON.parse(event.data);
          if (typeof data.unreadCount === "number") {
            setUnreadNotifications(data.unreadCount);
          }
          if (data.notification?.message) {
            showToast(data.notification.message, "info");
          }
          emitLocal("notification", data);
        } catch (err) {}
      });

      eventSource.addEventListener("notification-read", (event) => {
        try {
          const data = JSON.parse(event.data);
          if (typeof data.unreadCount === "number") {
            setUnreadNotifications(data.unreadCount);
          }
          emitLocal("notification", data);
        } catch (err) {}
      });

      eventSource.addEventListener("message-update", (event) => {
        try {
          const data = JSON.parse(event.data);
          if (typeof data.unreadCount === "number") {
            setUnreadMessages(data.unreadCount);
          }
          emitLocal("message-update", data);
        } catch (err) {}
      });

      eventSource.addEventListener("feed-update", (event) => {
        try {
          const data = JSON.parse(event.data);
          emitLocal("feed-update", data);
        } catch (err) {}
      });

      eventSource.addEventListener("network-update", (event) => {
        try {
          const data = JSON.parse(event.data);
          emitLocal("network-update", data);
        } catch (err) {}
      });
    } catch (err) {}

    const pollInterval = setInterval(() => {
      refreshCounts();
      if (isAccessTokenExpiringSoon(120_000)) {
        refreshAccessToken();
      }
    }, 15000);

    return () => {
      clearInterval(pollInterval);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [refreshCounts, emitLocal, showToast]);

  return (
    <RealtimeContext.Provider
      value={{
        unreadNotifications,
        unreadMessages,
        setUnreadNotifications,
        setUnreadMessages,
        refreshCounts,
        subscribeEvent,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
