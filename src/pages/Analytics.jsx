// Analytics.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer
} from "recharts";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

const COMPANIES = ["All", "Dept A", "Dept B", "Dept C"];
const ESG_CATEGORIES = ["All", "Environment (A)", "Social (B)", "Governance (C)"];
const COLORS = ["#10b981", "#f87171", "#3b82f6"];
const DEPT_CATEGORY_MAP = {
  a: "environment",
  b: "social",
  c: "governance",
};

export default function Analytics() {
  const [companyFilter, setCompanyFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });

  const [performance, setPerformance] = useState([]);
  const [risk, setRisk] = useState([]);
  const [trend, setTrend] = useState([]);
  const [kpi, setKpi] = useState({ totalCompanies: 0, avgEsg: 0, highRisk: 0, reportsThisMonth: 0 });
  const [tableData, setTableData] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);

  const role = localStorage.getItem("role") || "user";
  const username = localStorage.getItem("username") || "";

  const normalizeDept = (value) => {
    if (!value) return "";
    const raw = String(value).trim().toLowerCase();
    if (raw.startsWith("dept ")) return raw.replace("dept ", "").trim();
    return raw;
  };

  const normalizeCategory = (value) => {
    if (!value) return "";
    const raw = String(value).trim().toLowerCase();
    if (raw.includes("environment") || raw === "a") return "environment";
    if (raw.includes("social") || raw === "b") return "social";
    if (raw.includes("governance") || raw === "c") return "governance";
    return raw;
  };

  const getMappedCategoryFromDept = (deptValue) => {
    const dept = normalizeDept(deptValue);
    return DEPT_CATEGORY_MAP[dept] || "";
  };

  // ✅ Apply filters and save to localStorage (for dashboard sync)
  const parsePeriodDate = (value) => {
    if (!value) return null;
    const direct = new Date(value);
    if (!Number.isNaN(direct.getTime())) return direct;

    const match = String(value).match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
    if (!match) return null;
    const day = Number(match[1]);
    const month = Number(match[2]) - 1;
    const year = Number(match[3]);
    const parsed = new Date(year, month, day);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const applyFilters = (
    data = tableData,
    company = companyFilter,
    category = categoryFilter,
    range = dateRange
  ) => {
    const fromDate = range?.from ? new Date(`${range.from}T00:00:00`) : null;
    const toDate = range?.to ? new Date(`${range.to}T23:59:59`) : null;

    const filtered = data.filter((d) =>
      (() => {
        const mapped = getMappedCategoryFromDept(d.name);
        const effectiveCategory = mapped || normalizeCategory(d.category);
        return category === "All" || effectiveCategory === normalizeCategory(category);
      })() &&
      (company === "All" || normalizeDept(d.name) === normalizeDept(company)) &&
      (() => {
        if (!fromDate && !toDate) return true;
        const periodDate = parsePeriodDate(d.period);
        if (!periodDate) return false;
        if (fromDate && periodDate < fromDate) return false;
        if (toDate && periodDate > toDate) return false;
        return true;
      })()
    );

    const perfData = filtered.map((d) => ({ name: d.name, score: d.score }));
    setTrend(filtered.map((d) => ({ period: d.period, value: d.score })));
    setPerformance(perfData);
    setRisk(filtered.map((d) => ({ risk: d.risk, score: d.score })));

    // ✅ Store analytics data persistently
    localStorage.setItem("analyticsPerformance", JSON.stringify(perfData));
    localStorage.setItem("analyticsTableData", JSON.stringify(data));

    const totalCompanies = new Set(filtered.map((d) => d.name)).size;
    const avgEsg = filtered.reduce((acc, d) => acc + d.score, 0) / (filtered.length || 1);
    const highRisk = filtered.filter((d) => d.risk === "High").length;
    const reportsThisMonth = filtered.filter((d) => {
      const now = new Date();
      const date = parsePeriodDate(d.period);
      return !!date && date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;

    setKpi({ totalCompanies, avgEsg: Math.round(avgEsg), highRisk, reportsThisMonth });
  };

  // ✅ Load data from backend or localStorage on first mount
  useEffect(() => {
    const storedData = localStorage.getItem("analyticsTableData");
    if (storedData) {
      const parsed = JSON.parse(storedData);
      setTableData(parsed);
      applyFilters(parsed, companyFilter, categoryFilter, dateRange);
      return; // skip API fetch if stored
    }

    const fetchAnalytics = async () => {
      try {
        let url = "/api/analytics";
        if (role !== "admin") {
          url += `?user=${username}`;
        }
        const res = await axios.get(url);
        if (res.data && Array.isArray(res.data)) {
          setTableData(res.data);
          applyFilters(res.data, companyFilter, categoryFilter, dateRange);
        }
      } catch (err) {
        console.error("❌ Analytics fetch error:", err.message);
      }
    };

    fetchAnalytics();
  }, [role, username]);

  // ✅ Re-apply filters when user changes filters or uploads
  useEffect(() => {
    if (tableData.length > 0) {
      applyFilters(tableData, companyFilter, categoryFilter, dateRange);
    }
  }, [companyFilter, categoryFilter, dateRange.from, dateRange.to]);

  useEffect(() => {
    const mapped = getMappedCategoryFromDept(companyFilter);
    if (!mapped) return;

    if (mapped === "environment" && categoryFilter !== "Environment (A)") {
      setCategoryFilter("Environment (A)");
    }
    if (mapped === "social" && categoryFilter !== "Social (B)") {
      setCategoryFilter("Social (B)");
    }
    if (mapped === "governance" && categoryFilter !== "Governance (C)") {
      setCategoryFilter("Governance (C)");
    }
  }, [companyFilter, categoryFilter]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) setSelectedFile(file);
  };

  const handleAddFile = () => {
    if (!selectedFile) return;
    const file = selectedFile;

    const processParsedData = (data) => {
      if (!data || !data.length) {
        alert("No data found in file");
        return;
      }

      const parsedData = data.map((row, i) => {
        const keys = Object.keys(row).reduce((acc, key) => {
          acc[key.toLowerCase().trim()] = row[key];
          return acc;
        }, {});

        const score = Number(keys.score || keys.value || keys.esg || 0);
        let riskLevel = "Low";
        if (score >= 80) riskLevel = "High";
        else if (score >= 50) riskLevel = "Medium";

        return {
          period: keys.period || keys.date || `Row ${i + 1}`,
          score: score,
          name: keys.name || keys.department || keys.company || `Dept ${i + 1}`,
          category:
            getMappedCategoryFromDept(keys.name || keys.department || keys.company) ||
            keys.category ||
            keys.type ||
            "Environment",
          region: keys.region || keys.location || "All",
          risk: riskLevel,
        };
      });

      // ✅ Save uploaded data permanently in localStorage
      setTableData(parsedData);
      localStorage.setItem("analyticsTableData", JSON.stringify(parsedData));
      applyFilters(parsedData, companyFilter, categoryFilter, dateRange);
      alert("✅ File uploaded successfully! Data saved locally and synced with Dashboard.");
    };

    if (file.name.endsWith(".csv")) {
      Papa.parse(file, { header: true, skipEmptyLines: true, complete: (results) => processParsedData(results.data) });
    } else if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const data = new Uint8Array(evt.target.result);
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet);
        processParsedData(jsonData);
      };
      reader.readAsArrayBuffer(file);
    } else {
      alert("Unsupported file format");
    }
  };

  const handleExportCSV = () => {
    const csv = Papa.unparse(tableData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "analytics_data.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.text("Analytics Data", 14, 20);
    doc.autoTable({
      startY: 30,
      head: [["Name", "Score", "Category", "Risk", "Region", "Period"]],
      body: tableData.map((row) => [row.name, row.score, row.category, row.risk, row.region, row.period]),
    });
    doc.save("analytics_data.pdf");
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      {/* Filters */}
      <div className="mb-6 rounded-2xl bg-[#0f172a] border border-[#1f2937] p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="h-12 rounded-xl px-3 bg-white text-black"
          >
            {COMPANIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-12 rounded-xl px-3 bg-white text-black"
          >
            {ESG_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <input
            type="date"
            name="from"
            value={dateRange.from}
            onChange={(e) => setDateRange((prev) => ({ ...prev, from: e.target.value }))}
            className="h-12 rounded-xl px-3 bg-white text-black"
          />

          <input
            type="date"
            name="to"
            value={dateRange.to}
            onChange={(e) => setDateRange((prev) => ({ ...prev, to: e.target.value }))}
            className="h-12 rounded-xl px-3 bg-white text-black"
          />
        </div>

        <div className="mt-3 flex gap-2 items-center">
          <input type="file" accept=".csv,.xlsx,.xls" onChange={handleFileSelect} />
          <button onClick={handleAddFile} className="bg-blue-600 px-4 py-2 rounded-xl hover:bg-blue-700">Add</button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-gray-800 p-4 rounded-xl text-center">
          <h3 className="text-sm text-gray-400">Total Companies</h3>
          <p className="text-2xl font-bold text-cyan-400">{kpi.totalCompanies}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded-xl text-center">
          <h3 className="text-sm text-gray-400">Avg ESG Score</h3>
          <p className="text-2xl font-bold text-green-400">{kpi.avgEsg}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded-xl text-center">
          <h3 className="text-sm text-gray-400">High Risk Entities</h3>
          <p className="text-2xl font-bold text-red-400">{kpi.highRisk}</p>
        </div>
        <div className="bg-gray-800 p-4 rounded-xl text-center">
          <h3 className="text-sm text-gray-400">Reports This Month</h3>
          <p className="text-2xl font-bold text-yellow-400">{kpi.reportsThisMonth}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="bg-gray-800 p-4 rounded-xl">
          <h3 className="text-lg font-bold mb-2">Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trend}>
              <XAxis dataKey="period" stroke="#8884d8" />
              <YAxis />
              <RechartsTooltip />
              <Line type="monotone" dataKey="value" stroke="#10b981" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 p-4 rounded-xl">
          <h3 className="text-lg font-bold mb-2">Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performance}>
              <XAxis dataKey="name" stroke="#8884d8" />
              <YAxis />
              <RechartsTooltip />
              <Bar dataKey="score" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 p-4 rounded-xl">
          <h3 className="text-lg font-bold mb-2">Risk</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={risk} dataKey="score" nameKey="risk" cx="50%" cy="50%" outerRadius={100}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                {risk.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <RechartsTooltip formatter={(value, name) => [`${value}`, `${name}`]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Table & Export */}
      <div className="mt-6">
        <button onClick={handleExportCSV} className="bg-green-600 px-4 py-2 rounded-xl mr-2 hover:bg-green-700">Export CSV</button>
        <button onClick={handleExportPDF} className="bg-purple-600 px-4 py-2 rounded-xl hover:bg-purple-700">Export PDF</button>

        <table className="min-w-full mt-4 border border-gray-700">
          <thead className="bg-gray-800">
            <tr>
              <th className="p-2 border-b border-gray-700">Name</th>
              <th className="p-2 border-b border-gray-700">Score</th>
              <th className="p-2 border-b border-gray-700">Category</th>
              <th className="p-2 border-b border-gray-700">Risk</th>
              <th className="p-2 border-b border-gray-700">Region</th>
              <th className="p-2 border-b border-gray-700">Period</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row, idx) => (
              <tr key={idx} className="bg-gray-900">
                <td className="p-2 border-b border-gray-700">{row.name}</td>
                <td className="p-2 border-b border-gray-700">{row.score}</td>
                <td className="p-2 border-b border-gray-700">{row.category}</td>
                <td className="p-2 border-b border-gray-700">{row.risk}</td>
                <td className="p-2 border-b border-gray-700">{row.region}</td>
                <td className="p-2 border-b border-gray-700">{row.period}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
