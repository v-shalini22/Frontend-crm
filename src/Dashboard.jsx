/*import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from "react-router-dom";
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { BarElement } from "chart.js";  // 
//  add this here
import io from "socket.io-client";
import axios from "axios";
import ActivityTracker from "./pages/ActivityTracker";
import Analytics from "./pages/Analytics";
import ActiveCompanies from "./pages/companies";
import Compliances from "./pages/Compliances";
import Contacts from "./pages/Contacts";
import Notifications from "./pages/Notifications";
import LeadPipeline from "./pages/LeadPipeline";
import Reminders from "./pages/Reminders";
import Reports from "./pages/Reports";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler, BarElement); // ✅ updated

const socket = io("http://localhost:3001");

const sidebarLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/activity", label: "Activity Tracker", component: ActivityTracker },
  { to: "/analytics", label: "Analytics", component: Analytics },
  { to: "/companies", label: "Companies", component: ActiveCompanies },
  { to: "/compliances", label: "Compliances", component: Compliances },
  { to: "/contacts", label: "Contacts", component: Contacts },
  { to: "/notifications", label: "Notifications", component: Notifications },
  { to: "/pipeline", label: "Lead Status Pipeline", component: LeadPipeline },
  { to: "/reminders", label: "Reminders", component: Reminders },
  { to: "/reports", label: "Reports", component: Reports },
];

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [typedText, setTypedText] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [kpiData, setKpiData] = useState({
    admin: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    user: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    analytics: { performanceLabels: [], performanceScores: [] }
  });
  const navigate = useNavigate();

  const role = localStorage.getItem("adminRole") ? "admin" : "user";
  const username = localStorage.getItem("adminUsername") || localStorage.getItem("userUsername") || "User";
  const primaryRoleKey = role === "admin" ? "admin" : "user";
  const legacyRoleKey = role === "admin" ? "admins" : "users";
  const API_BASE = "http://localhost:5000/api";
  const calculateOverallPerformance = (scores = []) => {
    const numericScores = scores
      .map((score) => Number(score))
      .filter((score) => Number.isFinite(score));
    if (numericScores.length === 0) return 0;
    const total = numericScores.reduce((sum, score) => sum + score, 0);
    return Math.round(total / numericScores.length);
  };
  const calculateOverallPerformance = (scores = []) => {
    const numericScores = scores
      .map((score) => Number(score))
      .filter((score) => Number.isFinite(score));
    if (numericScores.length === 0) return 0;
    const total = numericScores.reduce((sum, score) => sum + score, 0);
    return Math.round(total / numericScores.length);
  };
  const API_BASE = "http://localhost:5000/api";
  const API_BASE = "http://localhost:5000/api";

  const activeModule =
    sidebarLinks.find((item) => item.to.replace("/", "") === activeTab)
      ?.component || null;

  // Typing effect for welcome text
  useEffect(() => {
    const welcomeText = `Welcome back, ${username}!`;
    setTypedText('');
    let i = 0;
    const interval = setInterval(() => {
      setTypedText((prev) => prev + welcomeText[i]);
      i++;
      if (i >= welcomeText.length) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [username]);

  // Socket.io connection
  useEffect(() => {
    socket.on("connect", () => console.log("Connected to socket:", socket.id));
    socket.on("statusUpdate", (data) => setKpiData((prev) => ({ ...prev, ...data })));
    socket.on("performanceUpdate", fetchPerformanceData);
    socket.on("reminderUpdate", fetchReminders);
    socket.on("notificationUpdate", fetchNotifications);
    return () => {
      socket.off("statusUpdate");
      socket.off("performanceUpdate");
      socket.off("reminderUpdate");
      socket.off("notificationUpdate");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch analytics performance data from backend (optional)
  const fetchPerformanceData = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/analytics");
      const analyticsKpis = res.data;
      setKpiData(prev => ({
        ...prev,
        analytics: {
          ...prev.analytics,
          performanceScores: [
            analyticsKpis.industryAvg || 0,
            analyticsKpis.yourScore || 0,
            analyticsKpis.topPerformer || 0,
            analyticsKpis.peersAvg || 0
          ],
          uptime: analyticsKpis.uptime || "0 Days, 0 hours",
          firstSeen: analyticsKpis.firstSeen || "--",
          collectedTime: analyticsKpis.collectedTime || "--",
          memory: analyticsKpis.memory || "0GB",
          salesOnline: analyticsKpis.salesOnline || 0,
          salesOffline: analyticsKpis.salesOffline || 0,
          marketingLeads: analyticsKpis.marketingLeads || 0
        }
      }));
    } catch (error) {
      console.error("Error fetching performance KPIs:", error);
    }
  };

  // ✅ Load and sync Analytics performance chart (from localStorage)
  useEffect(() => {
    const loadAnalyticsPerformance = () => {
      const storedPerf = localStorage.getItem("analyticsPerformance");
      if (storedPerf) {
        try {
          const parsed = JSON.parse(storedPerf);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const names = parsed.map((d) => d.name);
            const scores = parsed.map((d) => d.score);
            setKpiData(prev => ({
              ...prev,
              analytics: {
                ...prev.analytics,
                performanceLabels: names,
                performanceScores: scores,
              },
            }));
          }
        } catch (err) {
          console.error("Error parsing analyticsPerformance:", err);
        }
      }
    };

    loadAnalyticsPerformance();

    const handleStorageChange = (e) => {
      if (e.key === "analyticsPerformance") loadAnalyticsPerformance();
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  // Fetch reminders
  const fetchReminders = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/reminders");
      setReminders(res.data || []);
    } catch (err) {
      console.error("Error fetching reminders:", err);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/notifications");
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    }
  };

  // Fetch events + sales
  
  // 🟢 Fetch events, sales (only for user), reminders, notifications
/*useEffect(() => {
  const fetchEvents = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/events");
      const data = Array.isArray(res.data) ? res.data : [];
      setKpiData((prev) => ({
        ...prev,
        eventsLabels: data.map((e) => e.date || ""),
        eventsData: data.map((e) => e.count || 0),
      }));
    } catch (error) {
      console.error("Error fetching events:", error);
    }
  };

  const fetchSalesTrend = async () => {
    try {
      // ✅ Fetch only for "user" role
      const userRole = localStorage.getItem("userRole");
      const username = localStorage.getItem("userUsername");

      if (userRole === "user" && username) {
        const res = await axios.get(`http://localhost:3001/api/sales-trend?user=${username}`);
        const data = Array.isArray(res.data) ? res.data : [];

        setKpiData((prev) => ({
          ...prev,
          salesLabels: data.map((d) => d.month || ""),
          salesData: data.map((d) => d.sales || 0),
          analytics: {
            ...prev.analytics,
            salesOnline: 1, // user is online
            salesOffline: 0,
          },
        }));
      } else {
        // ✅ Skip for admin, set 0s
        setKpiData((prev) => ({
          ...prev,
          analytics: {
            ...prev.analytics,
            salesOnline: 0,
            salesOffline: 0,
          },
        }));
      }
    } catch (err) {
      console.error("Error fetching sales trend:", err);
    }
  };

  fetchEvents();
  fetchSalesTrend();
  fetchReminders();
  fetchNotifications();
}, []); // ✅ <-- Make sure this closing bracket and parenthesis are included
*
useEffect(() => {
  const fetchEvents = async () => {
    try {
      // ✅ Fetch company events from backend
      const res = await axios.get("http://localhost:3001/api/companies-kpis");
      console.log("Fetched company events:", res.data);

      const data = Array.isArray(res.data) ? res.data : [];

      // ✅ Map company event fields (you can adjust if your DB field names differ)
      setKpiData((prev) => ({
        ...prev,
        eventsLabels:
          data.length > 0
            ? data.map((e) => e.company_name || e.name || "Unknown Company")
            : prev.eventsLabels,
        eventsData:
          data.length > 0
            ? data.map((e) => e.event_count || e.events || 1) // default = 1 if not available
            : prev.eventsData,
      }));
    } catch (error) {
      console.error("Error fetching company events:", error);
    }
  };


  const fetchSalesTrend = async () => {
    try {
      const isAdmin = localStorage.getItem("adminRole");
      const username = localStorage.getItem("userUsername") || localStorage.getItem("adminUsername");

      if (!isAdmin && username) {
        const res = await axios.get(`http://localhost:3001/api/sales-trend?user=${username}`);
        const data = Array.isArray(res.data) ? res.data : [];

        setKpiData((prev) => ({
          ...prev,
          salesLabels: data.map((d) => d.month || ""),
          salesData: data.map((d) => d.sales || 0),
          analytics: {
            ...prev.analytics,
            salesOnline: 1,
            salesOffline: 0,
          },
        }));
      } else {
        setKpiData((prev) => ({
          ...prev,
          analytics: {
            ...prev.analytics,
            salesOnline: 0,
            salesOffline: 0,
          },
        }));
      }
    } catch (err) {
      console.error("Error fetching sales trend:", err);
    }
  };

  fetchEvents();
  fetchSalesTrend();
  fetchReminders();
  fetchNotifications();
}, []);

  const handleLogout = async () => {
    try {
      const userId = localStorage.getItem("userId") || localStorage.getItem("adminId");
      const role = localStorage.getItem("userRole") || localStorage.getItem("adminRole");
      if (!userId || !role) { navigate("/login"); return; }
      await axios.post("http://localhost:3001/api/login-kpis/logout", { userId, role });
      // notify server socket if you want: socket.emit("userOffline", { userId, role });
      localStorage.clear();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: true }, tooltip: { enabled: true } },
    scales: {
      x: { grid: { color: '#444' }, ticks: { color: '#111' } },
      y: { beginAtZero: true, suggestedMax: 5, grid: { color: '#444' }, ticks: { color: '#111' } },
    },
  };

  const eventsChartData = {
    labels: kpiData.eventsLabels || [],
    datasets: [
      {
        label: "Events",
        data: kpiData.eventsData || [],
        borderColor: "#87CEFA",
        backgroundColor: "rgba(135,206,250,0.25)",
        tension: 0.4,
        pointRadius: 6,
        pointHoverRadius: 10,
        pointBackgroundColor: "#87CEFA",
        pointBorderColor: "#87CEFA",
      },
    ],
  };

  const salesChartData = {
    labels: kpiData.salesLabels || [],
    datasets: [
      {
        label: "Sales Trend",
        data: kpiData.salesData || [],
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167,139,250,0.2)",
        tension: 0.4,
        pointRadius: 6,
        pointHoverRadius: 10,
      },
    ],
  };

  const filteredReminders = reminders.filter(rem => rem.title?.toLowerCase().includes(search.toLowerCase()));
  const filteredNotifications = notifications.filter(n => n.title?.toLowerCase().includes(search.toLowerCase()));
*/
/*import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from "react-router-dom";
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { BarElement } from "chart.js";
import socket from "./socket";   // ✅ FIXED
import axios from "axios";
import ActivityTracker from "./pages/ActivityTracker";
import Analytics from "./pages/Analytics";
import ActiveCompanies from "./pages/companies";
import Compliances from "./pages/Compliances";
import Contacts from "./pages/Contacts";
import Notifications from "./pages/Notifications";
import LeadPipeline from "./pages/LeadPipeline";
import Reminders from "./pages/Reminders";
import Reports from "./pages/Reports";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler, BarElement);

const sidebarLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/activity", label: "Activity Tracker", component: ActivityTracker },
  { to: "/analytics", label: "Analytics", component: Analytics },
  { to: "/companies", label: "Companies", component: ActiveCompanies },
  { to: "/compliances", label: "Compliances", component: Compliances },
  { to: "/contacts", label: "Contacts", component: Contacts },
  { to: "/notifications", label: "Notifications", component: Notifications },
  { to: "/pipeline", label: "Lead Status Pipeline", component: LeadPipeline },
  { to: "/reminders", label: "Reminders", component: Reminders },
  { to: "/reports", label: "Reports", component: Reports },
];

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [typedText, setTypedText] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [kpiData, setKpiData] = useState({
    admin: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    user: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    analytics: { performanceLabels: [], performanceScores: [] }
  });
  const navigate = useNavigate();

  const role = localStorage.getItem("adminRole") ? "admin" : "user";
  const username = localStorage.getItem("adminUsername") || localStorage.getItem("userUsername") || "User";
  const primaryRoleKey = role === "admin" ? "admin" : "user";
  const legacyRoleKey = role === "admin" ? "admins" : "users";

  const activeModule =
    sidebarLinks.find((item) => item.to.replace("/", "") === activeTab)
      ?.component || null;

  useEffect(() => {
    const welcomeText = `Welcome back, ${username}!`;
    setTypedText('');
    let i = 0;
    const interval = setInterval(() => {
      setTypedText((prev) => prev + welcomeText[i]);
      i++;
      if (i >= welcomeText.length) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [username]);

  useEffect(() => {
    socket.on("connect", () => console.log("Connected to socket:", socket.id));
    socket.on("statusUpdate", (data) => setKpiData((prev) => ({ ...prev, ...data })));
    socket.on("performanceUpdate", fetchPerformanceData);
    socket.on("reminderUpdate", fetchReminders);
    socket.on("notificationUpdate", fetchNotifications);
    socket.on("newNotification", fetchNotifications);
    return () => {
      socket.off("statusUpdate");
      socket.off("performanceUpdate");
      socket.off("reminderUpdate");
      socket.off("notificationUpdate");
      socket.off("newNotification");
    };
  }, []);

  const fetchPerformanceData = async () => {
    try {
      const res = await axios.get(`${API_BASE}/performance-benchmarking`);
      const analyticsKpis = res.data || {};
      const fallbackScores = [
        Number(analyticsKpis.industryAvg) || 0,
        Number(analyticsKpis.yourScore) || 0,
        Number(analyticsKpis.topPerformer) || 0,
        Number(analyticsKpis.peersAvg) || 0,
      ];
      const performanceScores =
        Array.isArray(analyticsKpis.performanceScores) && analyticsKpis.performanceScores.length > 0
          ? analyticsKpis.performanceScores.map((score) => Number(score) || 0)
          : fallbackScores;
      const performanceLabels =
        Array.isArray(analyticsKpis.performanceLabels) && analyticsKpis.performanceLabels.length > 0
          ? analyticsKpis.performanceLabels
          : ["Industry Avg.", "Your Score", "Top Performer", "Peers Avg."];

      setKpiData(prev => ({
        ...prev,
        analytics: {
          ...prev.analytics,
          performanceLabels,
          performanceScores,
          overallPerformance: calculateOverallPerformance(performanceScores),
          uptime: analyticsKpis.uptime || "0 Days, 0 hours",
          firstSeen: analyticsKpis.firstSeen || "--",
          collectedTime: analyticsKpis.collectedTime || "--",
          memory: analyticsKpis.memory || "0GB",
          salesOnline: analyticsKpis.salesOnline || 0,
          salesOffline: analyticsKpis.salesOffline || 0,
          marketingLeads: analyticsKpis.marketingLeads || 0
        }
      }));
    } catch (error) {
      console.error("Error fetching performance KPIs:", error);
    }
  };

  useEffect(() => {
    const loadAnalyticsPerformance = () => {
      const storedPerf = localStorage.getItem("analyticsPerformance");
      if (!storedPerf) return;

      try {
        const parsed = JSON.parse(storedPerf);
        if (!Array.isArray(parsed) || parsed.length === 0) return;

        const labels = parsed.map((item) => item?.name || "Unknown");
        const scores = parsed.map((item) => Number(item?.score) || 0);

        setKpiData((prev) => ({
          ...prev,
          analytics: {
            ...prev.analytics,
            performanceLabels: labels,
            performanceScores: scores,
            overallPerformance: calculateOverallPerformance(scores),
          },
        }));
      } catch (err) {
        console.error("Error parsing analyticsPerformance from localStorage:", err);
      }
    };

    loadAnalyticsPerformance();
    const handleStorage = (e) => {
      if (e.key === "analyticsPerformance") loadAnalyticsPerformance();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const fetchEventsData = async () => {
    const fallbackLabels = [];
    const fallbackData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      fallbackLabels.push(
        date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      );
      fallbackData.push(0);
    }

    const buildFromLocalActivities = () => {
      try {
        const raw = localStorage.getItem("activities");
        if (!raw) return { labels: fallbackLabels, data: fallbackData };

        const items = JSON.parse(raw);
        if (!Array.isArray(items) || items.length === 0) {
          return { labels: fallbackLabels, data: fallbackData };
        }

        const dayKeys = [];
        const dayMap = new Map();
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setHours(0, 0, 0, 0);
          d.setDate(d.getDate() - i);
          const key = d.toISOString().slice(0, 10);
          dayKeys.push(key);
          dayMap.set(key, 0);
        }

        items.forEach((item) => {
          const dateValue = item?.created_at || item?.createdAt || item?.date;
          if (!dateValue) return;
          const parsed = new Date(dateValue);
          if (Number.isNaN(parsed.getTime())) return;
          const key = parsed.toISOString().slice(0, 10);
          if (dayMap.has(key)) {
            dayMap.set(key, (dayMap.get(key) || 0) + 1);
          }
        });

        return {
          labels: dayKeys.map((key) =>
            new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })
          ),
          data: dayKeys.map((key) => dayMap.get(key) || 0),
        };
      } catch {
        return { labels: fallbackLabels, data: fallbackData };
      }
    };

    try {
      const res = await axios.get(`${API_BASE}/events`);
      const payload = res.data || {};

      const eventsLabels = Array.isArray(payload.eventsLabels)
        ? payload.eventsLabels
        : Array.isArray(payload)
          ? payload.map((item) => item?.date || item?.event_date || "")
          : [];

      const eventsData = Array.isArray(payload.eventsData)
        ? payload.eventsData.map((value) => Number(value) || 0)
        : Array.isArray(payload)
          ? payload.map((item) => Number(item?.count || item?.event_count || 0))
          : [];
      const localEvents = buildFromLocalActivities();
      const hasApiActivity = eventsData.some((value) => Number(value) > 0);

      setKpiData((prev) => ({
        ...prev,
        eventsLabels: hasApiActivity
          ? eventsLabels
          : localEvents.labels,
        eventsData: hasApiActivity
          ? eventsData
          : localEvents.data,
      }));
    } catch (error) {
      console.error("Error fetching events:", error);
      const localEvents = buildFromLocalActivities();
      setKpiData((prev) => ({
        ...prev,
        eventsLabels: localEvents.labels,
        eventsData: localEvents.data,
      }));
    }
  };

  const fetchSalesAnalytics = async () => {
    try {
      const res = await axios.get(`${API_BASE}/sales-analytics`);
      const data = res.data || {};
      setKpiData((prev) => ({
        ...prev,
        salesLabels: Array.isArray(data.salesLabels) ? data.salesLabels : [],
        salesData: Array.isArray(data.salesData) ? data.salesData : [],
        analytics: {
          ...prev.analytics,
          salesOnline: Number(data.salesOnline) || 0,
          salesOffline: Number(data.salesOffline) || 0,
          marketingLeads: Number(data.marketingLeads) || 0,
        },
      }));
    } catch (error) {
      console.error("Error fetching sales analytics:", error);
    }
  };

  const fetchReminders = async () => {
    try {
      const res = await axios.get(`${API_BASE}/reminders`);
      setReminders(res.data || []);
    } catch (err) {
      console.error("Error fetching reminders:", err);
    }
  };

  const fetchNotifications = async () => {
    const LOCAL_KEY = "notifications_local_cache";
    try {
      const res = await axios.get("/api/notifications-kpis");
      const mappedServer = Array.isArray(res.data)
        ? res.data.map((n) => ({
            id: n.id,
            type: n.type || "notification",
            title: n.title || n.message || "Notification",
            timestamp: n.timestamp || n.created_at || n.time || new Date().toISOString(),
          }))
        cd c:\Users\vvika\Downloads\CRM\crm-frontend
        npm start        cd c:\Users\vvika\Downloads\CRM\crm-frontend
        npm start        cd c:\Users\vvika\Downloads\CRM\crm-frontend
        npm start        cd c:\Users\vvika\Downloads\CRM\crm-frontend
        npm start        : [];

      let fallbackRecent = [];
      if (mappedServer.length === 0) {
        try {
          const recentRes = await axios.get(`${API_BASE}/notifications/recent`);
          fallbackRecent = Array.isArray(recentRes.data)
            ? recentRes.data.map((n) => ({
                id: n.id || `${n.timestamp || ""}-${n.title || ""}`,
                type: n.type || "notification",
                title: n.title || n.message || "Notification",
                timestamp: n.timestamp || n.created_at || new Date().toISOString(),
              }))
            : [];
        } catch (_err) {}
      }

      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      const cached = cachedRaw ? JSON.parse(cachedRaw) : [];

      const base = mappedServer.length > 0 ? mappedServer : fallbackRecent;
      const merged = [...base];
      const seen = new Set(base.map((n) => `${n.id}-${n.title}`));
      cached.forEach((n) => {
        const title = n.title || n.message || "Notification";
        const key = `${n.id}-${title}`;
        if (!seen.has(key)) {
          merged.push({
            id: n.id,
            type: n.type || "notification",
            title,
            timestamp: n.timestamp || n.created_at || n.time || new Date().toISOString(),
          });
        }
      });

      setNotifications(merged);
    } catch (err) {
      console.error("Error fetching notifications:", err);
      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          const mapped = Array.isArray(cached)
            ? cached.map((n) => ({            npm install
                  const role =
                    localStorage.getItem("adminRole") === "admin" ||
                    localStorage.getItem("role") === "admin"
                      ? "admin"
                      : "user";
                  const username =
                    localStorage.getItem("adminUsername") ||
                    localStorage.getItem("userUsername") ||
                    localStorage.getItem("username") ||
                    "User";
                  const userId =
                    localStorage.getItem("adminId") ||
                    localStorage.getItem("userId") ||
                    localStorage.getItem("id") ||
                    null;
                  const primaryRoleKey = role === "admin" ? "admin" : "user";
                ...
                  useEffect(() => {
                    socket.on("connect", () => console.log("Connected to socket:", socket.id));
                    socket.on("statusUpdate", (data) => {
                      setKpiData((prev) => {
                        if (data?.admin || data?.user) {
                          return { ...prev, ...data };
                        }
                
                        const flatUpdate = {};
                        ["onlineUsers", "offlineUsers", "marketingLeads"].forEach((key) => {
                          if (data?.[key] != null) {
                            flatUpdate[key] = Number(data[key]) || 0;
                          }
                        });
                
                        if (Object.keys(flatUpdate).length === 0) {
                          return prev;
                        }
                
                        return {
                          ...prev,
                          admin: { ...prev.admin, ...flatUpdate },
                          user: { ...prev.user, ...flatUpdate },
                        };
                      });
                    });
                    socket.on("performanceUpdate", fetchPerformanceData);
                    socket.on("reminderUpdate", fetchReminders);
                    socket.on("notificationUpdate", fetchNotifications);
                    socket.on("newNotification", fetchNotifications);
                    return () => {
                      socket.off("statusUpdate");
                      socket.off("performanceUpdate");
                      socket.off("reminderUpdate");
                      socket.off("notificationUpdate");
                      socket.off("newNotification");
                    };
                  }, []);                id: n.id,
                type: n.type || "notification",
                title: n.title || n.message || "Notification",
                timestamp: n.timestamp || n.created_at || n.time || new Date().toISOString(),
              }))
            : [];
          setNotifications(mapped);
        } catch (_e) {}
      }
    }
  };

  useEffect(() => {
    fetchPerformanceData();
    fetchEventsData();
    fetchSalesAnalytics();
    fetchReminders();
    fetchNotifications();
  }, []);

  const handleLogout = async () => {
    try {
      const userId = localStorage.getItem("userId") || localStorage.getItem("adminId");
      const role = localStorage.getItem("userRole") || localStorage.getItem("adminRole");
      if (!userId || !role) { navigate("/login"); return; }
      await axios.post(`${API_BASE}/login-kpis/logout`, { userId, role });
      localStorage.clear();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };
*/
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from "react-router-dom";
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { BarElement } from "chart.js";
import socket from "./socket";
import axios from "axios";
import ActivityTracker from "./pages/ActivityTracker";
import Analytics from "./pages/Analytics";
import ActiveCompanies from "./pages/companies";
import Compliances from "./pages/Compliances";
import Contacts from "./pages/Contacts";
import Notifications from "./pages/Notifications";
import LeadPipeline from "./pages/LeadPipeline";
import Reminders from "./pages/Reminders";
import Reports from "./pages/Reports";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler, BarElement);

const sidebarLinks = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/activity", label: "Activity Tracker", component: ActivityTracker },
  { to: "/analytics", label: "Analytics", component: Analytics },
  { to: "/companies", label: "Companies", component: ActiveCompanies },
  { to: "/compliances", label: "Compliances", component: Compliances },
  { to: "/contacts", label: "Contacts", component: Contacts },
  { to: "/notifications", label: "Notifications", component: Notifications },
  { to: "/pipeline", label: "Lead Status Pipeline", component: LeadPipeline },
  { to: "/reminders", label: "Reminders", component: Reminders },
  { to: "/reports", label: "Reports", component: Reports },
];

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [typedText, setTypedText] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [kpiData, setKpiData] = useState({
    admin: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    user: { onlineUsers: 0, offlineUsers: 0, marketingLeads: 0 },
    analytics: { performanceLabels: [], performanceScores: [] }
  });
  const navigate = useNavigate();

  const role = localStorage.getItem("adminRole") ? "admin" : "user";
  const username = localStorage.getItem("adminUsername") || localStorage.getItem("userUsername") || "User";
  const primaryRoleKey = role === "admin" ? "admin" : "user";
  const legacyRoleKey = role === "admin" ? "admins" : "users";
  const API_BASE = "http://localhost:5000/api";
  const calculateOverallPerformance = (scores = []) => {
    const numericScores = scores
      .map((score) => Number(score))
      .filter((score) => Number.isFinite(score));
    if (numericScores.length === 0) return 0;
    const total = numericScores.reduce((sum, score) => sum + score, 0);
    return Math.round(total / numericScores.length);
  };

  const activeModule =
    sidebarLinks.find((item) => item.to.replace("/", "") === activeTab)
      ?.component || null;

  useEffect(() => {
    const welcomeText = `Welcome back, ${username}!`;
    setTypedText('');
    let i = 0;
    const interval = setInterval(() => {
      setTypedText((prev) => prev + welcomeText[i]);
      i++;
      if (i >= welcomeText.length) clearInterval(interval);
    }, 80);
    return () => clearInterval(interval);
  }, [username]);

  useEffect(() => {
    socket.on("connect", () => console.log("Connected to socket:", socket.id));
    socket.on("statusUpdate", (data) => setKpiData((prev) => ({ ...prev, ...data })));
    socket.on("performanceUpdate", fetchPerformanceData);
    socket.on("reminderUpdate", fetchReminders);
    socket.on("notificationUpdate", fetchNotifications);
    socket.on("newNotification", fetchNotifications);
    return () => {
      socket.off("statusUpdate");
      socket.off("performanceUpdate");
      socket.off("reminderUpdate");
      socket.off("notificationUpdate");
      socket.off("newNotification");
    };
  }, []);

  const fetchPerformanceData = async () => {
    try {
      const res = await axios.get(`${API_BASE}/performance-benchmarking`);
      const analyticsKpis = res.data || {};
      const fallbackScores = [
        Number(analyticsKpis.industryAvg) || 0,
        Number(analyticsKpis.yourScore) || 0,
        Number(analyticsKpis.topPerformer) || 0,
        Number(analyticsKpis.peersAvg) || 0,
      ];
      const performanceScores =
        Array.isArray(analyticsKpis.performanceScores) && analyticsKpis.performanceScores.length > 0
          ? analyticsKpis.performanceScores.map((score) => Number(score) || 0)
          : fallbackScores;
      const performanceLabels =
        Array.isArray(analyticsKpis.performanceLabels) && analyticsKpis.performanceLabels.length > 0
          ? analyticsKpis.performanceLabels
          : ["Industry Avg.", "Your Score", "Top Performer", "Peers Avg."];

      setKpiData(prev => ({
        ...prev,
        analytics: {
          ...prev.analytics,
          performanceLabels,
          performanceScores,
          overallPerformance: calculateOverallPerformance(performanceScores),
          uptime: analyticsKpis.uptime || "0 Days, 0 hours",
          firstSeen: analyticsKpis.firstSeen || "--",
          collectedTime: analyticsKpis.collectedTime || "--",
          memory: analyticsKpis.memory || "0GB",
          salesOnline: analyticsKpis.salesOnline || 0,
          salesOffline: analyticsKpis.salesOffline || 0,
          marketingLeads: analyticsKpis.marketingLeads || 0
        }
      }));
    } catch (error) {
      console.error("Error fetching performance KPIs:", error);
    }
  };

  useEffect(() => {
    const loadAnalyticsPerformance = () => {
      const storedPerf = localStorage.getItem("analyticsPerformance");
      if (!storedPerf) return;

      try {
        const parsed = JSON.parse(storedPerf);
        if (!Array.isArray(parsed) || parsed.length === 0) return;

        const labels = parsed.map((item) => item?.name || "Unknown");
        const scores = parsed.map((item) => Number(item?.score) || 0);

        setKpiData((prev) => ({
          ...prev,
          analytics: {
            ...prev.analytics,
            performanceLabels: labels,
            performanceScores: scores,
            overallPerformance: calculateOverallPerformance(scores),
          },
        }));
      } catch (err) {
        console.error("Error parsing analyticsPerformance from localStorage:", err);
      }
    };

    loadAnalyticsPerformance();
    const handleStorage = (e) => {
      if (e.key === "analyticsPerformance") loadAnalyticsPerformance();
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const fetchEventsData = async () => {
    const fallbackLabels = [];
    const fallbackData = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      fallbackLabels.push(
        date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
      );
      fallbackData.push(0);
    }

    const parseActivityDate = (value) => {
      if (!value) return null;
      const direct = new Date(value);
      if (!Number.isNaN(direct.getTime())) return direct;

      // Supports formats like: 27/2/2026, 2:38:00 pm
      const match = String(value).match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m))?$/i
      );
      if (!match) return null;

      const day = Number(match[1]);
      const month = Number(match[2]) - 1;
      const year = Number(match[3]);
      let hour = Number(match[4] || 0);
      const minute = Number(match[5] || 0);
      const second = Number(match[6] || 0);
      const ampm = (match[7] || "").toLowerCase();

      if (ampm === "pm" && hour < 12) hour += 12;
      if (ampm === "am" && hour === 12) hour = 0;

      const parsed = new Date(year, month, day, hour, minute, second);
      if (Number.isNaN(parsed.getTime())) return null;
      return parsed;
    };

    const buildFromLocalActivities = () => {
      try {
        const raw = localStorage.getItem("activities");
        if (!raw) return { labels: fallbackLabels, data: fallbackData };

        const items = JSON.parse(raw);
        if (!Array.isArray(items) || items.length === 0) {
          return { labels: fallbackLabels, data: fallbackData };
        }

        const dayKeys = [];
        const dayMap = new Map();
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setHours(0, 0, 0, 0);
          d.setDate(d.getDate() - i);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          dayKeys.push(key);
          dayMap.set(key, 0);
        }

        items.forEach((item) => {
          const dateValue = item?.created_at || item?.createdAt || item?.date;
          const parsed = parseActivityDate(dateValue);
          if (!parsed) return;
          const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
          if (dayMap.has(key)) {
            dayMap.set(key, (dayMap.get(key) || 0) + 1);
          }
        });

        return {
          labels: dayKeys.map((key) =>
            new Date(`${key}T00:00:00`).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })
          ),
          data: dayKeys.map((key) => dayMap.get(key) || 0),
        };
      } catch {
        return { labels: fallbackLabels, data: fallbackData };
      }
    };

    try {
      const res = await axios.get(`${API_BASE}/events`);
      const payload = res.data || {};
      const eventsLabels = Array.isArray(payload.eventsLabels)
        ? payload.eventsLabels
        : [];
      const eventsData = Array.isArray(payload.eventsData)
        ? payload.eventsData.map((value) => Number(value) || 0)
        : [];
      const hasApiActivity = eventsData.some((value) => value > 0);
      const localEvents = buildFromLocalActivities();

      setKpiData((prev) => ({
        ...prev,
        eventsLabels: hasApiActivity
          ? eventsLabels
          : localEvents.labels,
        eventsData: hasApiActivity
          ? eventsData
          : localEvents.data,
      }));
    } catch (error) {
      console.error("Error fetching events:", error);
      const localEvents = buildFromLocalActivities();
      setKpiData((prev) => ({
        ...prev,
        eventsLabels: localEvents.labels,
        eventsData: localEvents.data,
      }));
    }
  };

  const fetchSalesAnalytics = async () => {
    try {
      const res = await axios.get(`${API_BASE}/sales-analytics`);
      const data = res.data || {};
      setKpiData((prev) => ({
        ...prev,
        salesLabels: Array.isArray(data.salesLabels) ? data.salesLabels : [],
        salesData: Array.isArray(data.salesData) ? data.salesData : [],
        analytics: {
          ...prev.analytics,
          salesOnline: Number(data.salesOnline) || 0,
          salesOffline: Number(data.salesOffline) || 0,
          marketingLeads: Number(data.marketingLeads) || 0,
        },
      }));
    } catch (error) {
      console.error("Error fetching sales analytics:", error);
    }
  };

  const fetchReminders = async () => {
    try {
      const res = await axios.get(`${API_BASE}/reminders`);
      setReminders(res.data || []);
    } catch (err) {
      console.error("Error fetching reminders:", err);
    }
  };

  const fetchNotifications = async () => {
    const LOCAL_KEY = "notifications_local_cache";
    try {
      const res = await axios.get("/api/notifications-kpis");
      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      const cached = cachedRaw ? JSON.parse(cachedRaw) : [];
      const readByKey = new Map(
        (Array.isArray(cached) ? cached : []).map((n) => {
          const title = n.title || n.message || "Notification";
          return [`${n.id}-${title}`, Boolean(n.read)];
        })
      );
      const serverData = Array.isArray(res.data)
        ? res.data.map((n) => ({
            id: n.id,
            type: n.type || "notification",
            title: n.title || n.message || "Notification",
            timestamp: n.timestamp || n.created_at || n.time || new Date().toISOString(),
            read: Boolean(n.read),
          }))
        : [];

      let recentData = [];
      if (serverData.length === 0) {
        try {
          const recentRes = await axios.get(`${API_BASE}/notifications/recent`);
          recentData = Array.isArray(recentRes.data)
            ? recentRes.data.map((n, idx) => ({
                id: n.id || `recent-${idx}`,
                type: n.type || "notification",
                title: n.title || n.message || "Notification",
                timestamp: n.timestamp || n.created_at || new Date().toISOString(),
                read: Boolean(n.read),
              }))
            : [];
        } catch (_err) {}
      }

      const base = serverData.length > 0 ? serverData : recentData;
      const withReadState = base.map((n) => {
        const key = `${n.id}-${n.title || "Notification"}`;
        return { ...n, read: Boolean(n.read || readByKey.get(key)) };
      });
      const sortedRecent = [...withReadState].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setNotifications(sortedRecent);
    } catch (err) {
      console.error("Error fetching notifications:", err);
      const cachedRaw = localStorage.getItem(LOCAL_KEY);
      if (cachedRaw) {
        try {
          const cached = JSON.parse(cachedRaw);
          const mapped = Array.isArray(cached)
            ? cached.map((n) => ({
                id: n.id,
                type: n.type || "notification",
                title: n.title || n.message || "Notification",
                timestamp: n.timestamp || n.created_at || n.time || new Date().toISOString(),
                read: Boolean(n.read),
              }))
            : [];
          const sortedCached = [...mapped].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          setNotifications(sortedCached);
        } catch (_e) {}
      }
    }
  };

  const fetchLoginStatus = async () => {
    try {
      const res = await axios.get(`${API_BASE}/login-kpis/status`);
      const data = res.data || {};
      setKpiData((prev) => ({
        ...prev,
        admin: data.admin || prev.admin,
        admins: data.admins || prev.admins,
        user: data.user || prev.user,
        users: data.users || prev.users,
      }));
    } catch (err) {
      console.error("Error fetching login status:", err);
    }
  };

  useEffect(() => {
    fetchLoginStatus();
    fetchPerformanceData();
    fetchEventsData();
    fetchSalesAnalytics();
    fetchReminders();
    fetchNotifications();
  }, []);

  const handleLogout = async () => {
    try {
      const userId = localStorage.getItem("userId") || localStorage.getItem("adminId");
      const role = localStorage.getItem("userRole") || localStorage.getItem("adminRole");
      if (!userId || !role) { navigate("/login"); return; }
      await axios.post(`${API_BASE}/login-kpis/logout`, { userId, role });
      localStorage.clear();
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  /* 🔥 RESTORED MISSING VARIABLES */

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: true }, tooltip: { enabled: true } },
    scales: {
      x: { grid: { color: '#444' }, ticks: { color: '#111' } },
      y: { beginAtZero: true, suggestedMax: 5, grid: { color: '#444' }, ticks: { color: '#111' } },
    },
  };

  const eventsChartData = {
    labels: kpiData.eventsLabels || [],
    datasets: [
      {
        label: "Events",
        data: kpiData.eventsData || [],
        borderColor: "#87CEFA",
        backgroundColor: "rgba(135,206,250,0.25)",
        tension: 0.4,
        pointRadius: 6,
        pointHoverRadius: 10,
        pointBackgroundColor: "#87CEFA",
        pointBorderColor: "#87CEFA",
      },
    ],
  };

  const salesChartData = {
    labels: kpiData.salesLabels || [],
    datasets: [
      {
        label: "Sales Trend",
        data: kpiData.salesData || [],
        borderColor: "#a78bfa",
        backgroundColor: "rgba(167,139,250,0.2)",
        tension: 0.4,
        pointRadius: 6,
        pointHoverRadius: 10,
      },
    ],
  };

  const filteredReminders = reminders.filter(rem =>
    rem.title?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredNotifications = notifications.filter((n) =>
    `${n.title || ""} ${n.message || ""}`.toLowerCase().includes(search.toLowerCase())
  );
  const notificationsToShow = filteredNotifications.filter((n) => !n.read);


  return (
    <div className="flex min-h-screen bg-[#013220] text-white font-sans">
      {/* Sidebar */}
      <aside className="w-64 min-h-screen bg-[#013220] shadow-xl p-6 flex flex-col sidebar-animate">
        <div className="flex flex-col items-center mb-8">
          <img src="/assets/logo1.png" alt="Logo" className="h-24 mb-2 drop-shadow-glow" />
          <div className="text-lg font-bold text-white mt-2">{username}</div>
          <div className="text-xs text-purple-300 font-semibold">{role === "admin" ? "Admin" : "User"}</div>
        </div>
        <nav className="flex-1 space-y-3 text-base font-medium">
          {[sidebarLinks[0], ...sidebarLinks.slice(1).sort((a,b)=>a.label.localeCompare(b.label))].map(item => {
            const isActive = (item.to.replace("/", "") === activeTab);
            return (
              <button
                key={item.to}
                onClick={() => { setActiveTab(item.to.replace("/", "")); if(item.to === "/dashboard") navigate("/dashboard"); }}
                className={`relative flex items-center gap-3 px-4 py-2 rounded-xl transition-all duration-300 font-semibold ${isActive ? "sidebar-active-glow" : ""}`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-6 w-full px-4 py-2 bg-red-600 rounded-lg hover:bg-red-500 transition"
          >
            Logout
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 bg-[#013220] p-8 overflow-y-auto">
        <div className="w-full max-w-3xl mx-auto mb-8">
          <input
            type="text"
            placeholder="Search..."
            className="w-full p-3 rounded-lg bg-[#025c2a] text-sm text-white placeholder-white border border-[#025c2a] focus:outline-none focus:ring-2 focus:ring-green-700 transition"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <p className="mt-4 text-xl font-semibold">{typedText}</p>
        </div>

        {activeTab === "dashboard" ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {[["onlineUsers", "Online Users"], ["offlineUsers", "Offline Users"], ["marketingLeads", "Marketing Leads"]].map(([key, label]) => (
                <div key={key} className="glass-card flex flex-col items-center justify-center p-6">
                  <span className="text-4xl font-extrabold">{kpiData.user?.[key] ?? kpiData.users?.[key] ?? (key === "marketingLeads" ? (kpiData.analytics?.marketingLeads || 0) : 0)}</span>
                  <span className="text-lg mt-2">{label}</span>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {/* ✅ Fixed Performance Benchmarking */}
              {/* 🟢 Performance Benchmarking (Bar Chart) */}
<div className="glass-card p-4">
  <p className="text-lg font-semibold mb-4">Performance Benchmarking</p>
  <p className="text-sm mb-3">
    Overall Performance:{" "}
    <span className="font-bold text-green-700">
      {kpiData.analytics?.overallPerformance ?? 0}%
    </span>
  </p>
  <Line
    data={{
      labels:
        kpiData.analytics?.performanceLabels?.length > 0
          ? kpiData.analytics.performanceLabels
          : ["Industry Avg.", "Your Score", "Top Performer", "Peers Avg."],
      datasets: [
        {
          type: "bar",
          label: "Score (%)",
          data:
            kpiData.analytics?.performanceScores?.length > 0
              ? kpiData.analytics.performanceScores
              : [0, 0, 0, 0],
          backgroundColor: [
            "rgba(255, 159, 64, 0.7)",
            "rgba(54, 162, 235, 0.7)",
            "rgba(75, 192, 192, 0.7)",
            "rgba(153, 102, 255, 0.7)",
          ],
          borderColor: [
            "rgba(255, 159, 64, 1)",
            "rgba(54, 162, 235, 1)",
            "rgba(75, 192, 192, 1)",
            "rgba(153, 102, 255, 1)",
          ],
          borderWidth: 2,
          borderRadius: 10,
        },
      ],
    }}
    options={{
      ...chartOptions,
      plugins: {
        ...chartOptions.plugins,
        legend: { display: false },
        title: {
          display: true,
          text: "Performance Comparison",
          color: "#111",
          font: { size: 14 },
        },
      },
      scales: {
        x: {
          grid: { color: "rgba(255,255,255,0.1)" },
          ticks: { color: "#111" },
        },
        y: {
          beginAtZero: true,
          grid: { color: "rgba(255,255,255,0.1)" },
          ticks: { color: "#111" },
        },
      },
    }}
  />
</div>


              {/* Events */}
              <div className="glass-card p-4">
                <p className="text-lg font-semibold mb-2">Events</p>
                {Array.isArray(kpiData.eventsData) &&
                kpiData.eventsData.every((value) => Number(value) === 0) ? (
                  <p className="text-sm text-gray-500 mb-2">
                    No events yet. Add activity records to populate this chart.
                  </p>
                ) : null}
                <Line data={eventsChartData} options={chartOptions} />
              </div>

              {/* Sales Analytics */}
             {/* 🟢 Sales Analytics (Live User Status) */}
<div className="glass-card p-4">
  <p className="text-lg font-semibold">Sales Analytics</p>

  <div className="grid grid-cols-3 gap-4 mt-2 mb-4">
    <div className="flex flex-col items-center justify-center p-2 bg-[#f0f0f0] text-black rounded-lg">
      <span className="text-2xl font-bold">
        {kpiData.analytics?.salesOnline || 0}
      </span>
      <span className="text-sm mt-1">Online</span>
    </div>

    <div className="flex flex-col items-center justify-center p-2 bg-[#f0f0f0] text-black rounded-lg">
      <span className="text-2xl font-bold">
        {kpiData.analytics?.salesOffline || 0}
      </span>
      <span className="text-sm mt-1">Offline</span>
    </div>

    <div className="flex flex-col items-center justify-center p-2 bg-[#f0f0f0] text-black rounded-lg">
      <span className="text-2xl font-bold">{kpiData.analytics?.marketingLeads || 0}</span>
      <span className="text-sm mt-1">Marketing</span>
    </div>
  </div>

  <Line data={salesChartData} options={chartOptions} />
</div>


              {/* Device Stats */}
             {/* 🧠 Device Stats (Auto Updated) */}
<div className="glass-card p-4 space-y-2">
  <p className="text-lg font-semibold">Device Stats</p>

  {/* 🟢 Uptime */}
  <p>
    Uptime:{" "}
    <span className="font-bold text-green-600">
      {
        !localStorage.getItem("adminRole")
          ? "Active Now"
          : (kpiData.analytics?.uptime || "0 Days, 0 Hours")
      }
    </span>
  </p>

  {/* 🟢 First Seen */}
  <p>
    First Seen:{" "}
    <span className="font-bold">
      {kpiData.analytics?.firstSeen && kpiData.analytics.firstSeen !== "--"
        ? kpiData.analytics.firstSeen
        : new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
    </span>
  </p>

  {/* 🟢 Collected Time */}
  <p>
    Collected Time:{" "}
    <span className="font-bold">
      {kpiData.analytics?.collectedTime && kpiData.analytics.collectedTime !== "--"
        ? kpiData.analytics.collectedTime
        : new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
    </span>
  </p>

  {/* 🟢 Memory Usage */}
  <p>
    Memory Space:{" "}
    <span className="font-bold">
      {kpiData.analytics?.memory
        ? `${kpiData.analytics.memory}`
        : "1.5 GB Used / 4 GB Total"}
    </span>
  </p>
</div>

              {/* Reminders */}
              <div className="glass-card p-4">
                <p className="text-lg font-semibold mb-2">Reminders (Live)</p>
                <ul className="mt-4 text-base space-y-1">
                  {filteredReminders.length === 0 ? (
                    <li className="text-gray-400">No reminders found.</li>
                  ) : (
                    filteredReminders.map((rem, idx) => (
                      <li key={idx}>
                        <span className="font-bold">{rem.title}</span>
                        <span className="ml-2 text-xs">({rem.due_date ? new Date(rem.due_date).toLocaleDateString() : "--"})</span>
                      </li>
                    ))
                  )}
                </ul>
                <Link to="/reminders" className="hover:underline text-xs mt-2 block">View All</Link>
              </div>

              {/* Notifications */}
              <div className="glass-card p-4">
                <p className="text-lg font-semibold mb-2">Real-Time Notifications & Alerts</p>
                <ul className="text-base space-y-1">
                  {notificationsToShow.length === 0 ? (
                    <li className="text-gray-400">No notifications found.</li>
                  ) : (
                    notificationsToShow.slice(0, 6).map((n, i) => (
                      <li key={i}>
                        <span className="font-bold">{n.type}:</span> {n.title}
                        <span className="block text-xs">{n.timestamp}</span>
                      </li>
                    ))
                  )}
                </ul>
                <Link to="/notifications" className="hover:underline text-xs mt-2 block">View All</Link>
              </div>
            </div>
          </>
        ) : (
          <div className="mt-4">
            {activeModule ? React.createElement(activeModule) : <p>Module not found</p>}
          </div>
        )}
      </main>

      {/* Styles */}
      <style>{`
        .glass-card {
          background: #efedf1ff;
          color: #111;
          border-radius: 1.5rem;
          box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
          padding: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .kpi-card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem; }
        .animate-fade-in { animation: fadeIn 0.8s ease forwards; }
        @keyframes fadeIn { 0% { opacity:0; transform:translateY(10px); } 100% { opacity:1; transform:translateY(0); } }
        .sidebar-animate { animation: slideIn 0.5s ease forwards; }
        @keyframes slideIn { 0% { transform:translateX(-20px); opacity:0 } 100% { transform:translateX(0); opacity:1 } }
        .sidebar-active-glow { background: rgba(34, 211, 238, 0.15); }
        .drop-shadow-glow { filter: drop-shadow(0 0 8px #e879f9) drop-shadow(0 0 16px #ac8bfaff); }
      `}</style>
    </div>
  );
};

export default Dashboard;


