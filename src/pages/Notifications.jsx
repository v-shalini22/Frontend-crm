// src/pages/Notifications.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import confetti from "canvas-confetti";
import socket from "../socket";

function NotificationBadge({ count }) {
  if (!count) return null;
  return (
    <span className="ml-2 inline-block bg-pink-500 text-white text-xs rounded-full px-2 py-0.5 font-bold">
      {count}
    </span>
  );
}

function LiveAlertToast({ alert, onClose }) {
  const audioRef = useRef(null);

  useEffect(() => {
    if (!alert) return;

    confetti({ particleCount: 45, spread: 60, origin: { y: 0.4 } });
    if (!audioRef.current) {
      audioRef.current = new Audio(
        "https://assets.mixkit.co/sfx/preview/mixkit-bell-notification-933.mp3"
      );
    }
    audioRef.current.play().catch(() => {});
  }, [alert]);

  if (!alert) return null;
  return (
    <div className="fixed top-6 right-6 z-50 bg-pink-500 text-white px-6 py-3 rounded-xl shadow-lg flex items-center gap-3">
      <span className="font-bold">Alert</span>
      <span>{alert}</span>
      <button
        className="ml-4 text-xs bg-white/20 px-2 py-1 rounded hover:bg-white/40"
        onClick={onClose}
      >
        Close
      </button>
    </div>
  );
}

function ReminderScheduler({ show, value, onChange, onSchedule, onCancel }) {
  if (!show) return null;
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-[#232946] rounded-2xl p-8 shadow-2xl min-w-[300px]">
        <h3 className="text-lg font-bold mb-4 text-white">Schedule Reminder</h3>
        <input
          type="text"
          value={value}
          onChange={onChange}
          placeholder="Enter reminder details..."
          className="w-full mb-4 px-3 py-2 rounded bg-[#181c2f] text-white border border-purple-500 focus:outline-none"
        />
        <div className="flex gap-4">
          <button
            onClick={onSchedule}
            className="bg-pink-500 hover:bg-pink-600 px-4 py-2 rounded text-white font-bold"
          >
            Schedule
          </button>
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded text-purple-200 border border-purple-500 hover:bg-purple-900"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [showScheduler, setShowScheduler] = useState(false);
  const [newReminder, setNewReminder] = useState("");
  const [liveAlert, setLiveAlert] = useState(null);
  const navigate = useNavigate();
  const LOCAL_KEY = "notifications_local_cache";

  const normalize = (row) => {
    const timeValue = row?.timestamp || row?.created_at || row?.time;
    return {
      id: row?.id || Date.now(),
      type: row?.type || "notification",
      message: row?.message || row?.title || "Notification",
      time: timeValue ? new Date(timeValue).toLocaleString() : "Just now",
      read: Boolean(row?.read),
    };
  };

  const fetchNotifications = async () => {
    try {
      const res = await axios.get("/api/notifications-kpis");
      const serverData = Array.isArray(res.data) ? res.data.map(normalize) : [];
      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      const cachedData = cachedRaw ? JSON.parse(cachedRaw) : [];

      const cachedByKey = new Map(
        cachedData.map((n) => [`${n.id}-${n.message}`, n])
      );

      const merged = serverData.map((n) => {
        const key = `${n.id}-${n.message}`;
        const cached = cachedByKey.get(key);
        return cached ? { ...n, read: Boolean(n.read || cached.read) } : n;
      });

      const existing = new Set(merged.map((n) => `${n.id}-${n.message}`));
      cachedData.forEach((n) => {
        const key = `${n.id}-${n.message}`;
        if (!existing.has(key)) merged.push(n);
      });

      setNotifications(merged);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(merged));
    } catch (err) {
      console.error("Error fetching notifications:", err);
      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      if (cachedRaw) {
        try {
          setNotifications(JSON.parse(cachedRaw));
        } catch (_e) {}
      }
    }
  };

  useEffect(() => {
    const cachedRaw = localStorage.getItem(LOCAL_KEY);
    if (cachedRaw) {
      try {
        setNotifications(JSON.parse(cachedRaw));
      } catch (_e) {}
    }

    fetchNotifications();
    const poll = setInterval(fetchNotifications, 10000);

    const refresh = () => fetchNotifications();
    socket.on("notificationUpdate", refresh);
    socket.on("newNotification", refresh);

    return () => {
      clearInterval(poll);
      socket.off("notificationUpdate", refresh);
      socket.off("newNotification", refresh);
    };
  }, []);

  const markAsRead = (id) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const addReminder = async () => {
    if (!newReminder.trim()) return;
    const message = `Reminder scheduled: ${newReminder.trim()}`;
    const localNotification = {
      id: `local-${Date.now()}`,
      type: "reminder",
      message,
      time: "Just now",
      read: false,
    };

    // Show immediately in UI
    setNotifications((prev) => {
      const updated = [localNotification, ...prev];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
      return updated;
    });
    setLiveAlert(message);
    setNewReminder("");
    setShowScheduler(false);

    try {
      const userId = Number.parseInt(
        localStorage.getItem("userId") || localStorage.getItem("adminId"),
        10
      );
      const payload = Number.isInteger(userId) && userId > 0
        ? { message, user_id: userId }
        : { message };
      const res = await axios.post("/api/notifications-kpis", payload);
      const saved = normalize(res.data);
      setNotifications((prev) => {
        const withoutLocal = prev.filter((n) => n.id !== localNotification.id);
        const updated = [saved, ...withoutLocal];
        localStorage.setItem(LOCAL_KEY, JSON.stringify(updated));
        return updated;
      });
      fetchNotifications();
    } catch (err) {
      console.error("Error creating notification:", err.response?.data || err.message);
    }
  };

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const visibleNotifications = useMemo(
    () => notifications.filter((n) => !n.read),
    [notifications]
  );

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#232946]/80 to-[#0f2027]/90 p-8 text-white">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <button
            onClick={() => navigate("/dashboard")}
            className="bg-purple-600 hover:bg-pink-600 px-4 py-2 rounded text-white font-bold"
          >
            Back to Dashboard
          </button>
          <h2 className="text-2xl font-bold flex items-center">
            Real-Time Notifications & Alerts
            <NotificationBadge count={unreadCount} />
          </h2>
        </div>

        <div className="flex justify-between items-center mb-6">
          <span className="text-lg font-semibold text-purple-200">Live Notifications</span>
          <button
            onClick={() => setShowScheduler(true)}
            className="bg-pink-500 hover:bg-pink-600 px-4 py-2 rounded text-white font-bold"
          >
            + Schedule Reminder
          </button>
        </div>

        <ul className="space-y-4">
          {visibleNotifications.length === 0 ? (
            <li className="text-gray-300">No notifications available.</li>
          ) : (
            visibleNotifications.map((n) => (
              <li
                key={n.id}
                className="rounded-xl p-4 shadow-lg bg-gradient-to-br from-[#232946]/80 to-[#2c5364]/80 border-l-4 border-blue-400 flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold mr-1">
                    {n.type === "report" ? "Report" : n.type === "reminder" ? "Reminder" : "Notification"}
                  </span>
                  {n.message}
                  <div className="text-xs text-purple-200 mt-1">{n.time}</div>
                </div>
                <button
                  onClick={() => markAsRead(n.id)}
                  className="ml-4 px-3 py-1 rounded bg-purple-600 text-xs text-white hover:bg-pink-500"
                >
                  Mark as read
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      <LiveAlertToast alert={liveAlert} onClose={() => setLiveAlert(null)} />

      <ReminderScheduler
        show={showScheduler}
        value={newReminder}
        onChange={(e) => setNewReminder(e.target.value)}
        onSchedule={addReminder}
        onCancel={() => setShowScheduler(false)}
      />
    </div>
  );
}
