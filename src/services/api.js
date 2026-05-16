/*export async function fetchSummary() {
  const res = await fetch("/api/summary");
  return await res.json();
}

export async function fetchLeadsTrend() {
  const res = await fetch("/api/leads");
  return await res.json();
}

export async function fetchRecentLeads() {
  const res = await fetch("/api/recent-leads");
  return await res.json();
}

export async function fetchESGBreakdown() {
  const res = await fetch("/api/esg-breakdown");
  return await res.json();
}*/
// src/services/api.js (or wherever api.js lives)
/*import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

export default api;*/
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",   // 👈 point to backend
  headers: { "Content-Type": "application/json" },
});

export default api;

