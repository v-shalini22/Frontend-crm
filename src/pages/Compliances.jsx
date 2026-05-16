// compliances.jsx
import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import "jspdf-autotable";

const USER_ROLE = "officer"; // "officer" full access, "auditor" view only

const STATUS_COLORS = {
  "Pending": "bg-yellow-100 text-yellow-800",
  "Under Review": "bg-blue-100 text-blue-800",
  "Approved": "bg-green-100 text-green-800",
  "Rejected": "bg-red-100 text-red-800",
};

const FILE_TYPES = [
  { label: "PDF", accept: ".pdf" },
  { label: "Excel", accept: ".xlsx,.xls" },
  { label: "Word", accept: ".doc,.docx" },
  { label: "ZIP", accept: ".zip" },
];

const REG_TYPES = ["SEBI", "BRSR", "ISO", "GRI"];
const DEPARTMENTS = ["HR", "Legal", "Sustainability", "Finance"];

export default function Compliances() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [filters, setFilters] = useState({ type: "", status: "", date: "", department: "", owner: "" });
  const [search, setSearch] = useState("");
  const [calendarMonth, setCalendarMonth] = useState("2025-07");
  const [selectedDate, setSelectedDate] = useState("");
  const fileInput = useRef();

  // ✅ Fetch compliance documents
  /*useEffect(() => {
    const fetchCompliances = async () => {
      try {
        const res = await axios.get("http://localhost:3001/api/compliances");
        const complianceDocs = res.data.map((c, index) => ({
          id: c.id || index + 1,
          name: c.name || c.title || "Untitled Document",
          department: c.department || "Unknown",
          owner: c.owner || "N/A",
          status: c.status || "Pending",
          reviewer: c.reviewer || "",
          deadline: c.deadline ? new Date(c.deadline).toISOString().slice(0, 10) : "",
          remarks: c.remarks || "",
          submitted: c.submitted
            ? new Date(c.submitted).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10),
          attachments: c.attachments || [],
          type: c.type || "Compliance",
        }));
        setDocs(complianceDocs);
      } catch (err) {
        console.error("Error fetching compliances:", err);
      }
    };
    fetchCompliances();
  }, []);
*/
// ✅ Fetch compliance documents
useEffect(() => {
  const fetchCompliances = async () => {
    try {
      const res = await axios.get("/api/compliances"); // ✅ using proxy
      const complianceDocs = res.data.map((c, index) => ({
        id: c.id || index + 1,
        name: c.name || c.title || "Untitled Document",
        department: c.department || "Unknown",
        owner: c.owner || "N/A",
        status: c.status || "Pending",
        reviewer: c.reviewer || "",
        deadline: c.deadline
          ? new Date(c.deadline).toISOString().slice(0, 10)
          : "",
        remarks: c.remarks || "",
        submitted: c.submitted
          ? new Date(c.submitted).toISOString().slice(0, 10)
          : new Date().toISOString().slice(0, 10),
        attachments: c.attachments || [],
        type: c.type || "Compliance",
      }));
      setDocs(complianceDocs);
    } catch (err) {
      console.error("Error fetching compliances:", err);
    }
  };

  fetchCompliances();
}, []);
  // ✅ Fetch reminders
  /*useEffect(() => {
    const fetchReminders = async () => {
      try {
        const res = await axios.get("http://localhost:3001/api/reminders-kpis");
        const reminderData = res.data.map((r, index) => ({
          id: `reminder-${r.id || index + 1}`,
          name: r.title || "Untitled Reminder",
          type: "Reminder",
          owner: r.owner || "N/A",
          status: r.status || "Pending",
          deadline: r.due_date ? new Date(r.due_date).toISOString().slice(0, 10) : "",
        }));
        setReminders(reminderData);
      } catch (err) {
        console.error("Error fetching reminders:", err);
      }
    };
    fetchReminders();
  }, []);
*/
// ✅ Fetch reminders
useEffect(() => {
  const fetchReminders = async () => {
    try {
      const res = await axios.get("/api/reminders-kpis"); // ✅ using proxy

      const reminderData = res.data.map((r, index) => ({
        id: `reminder-${r.id || index + 1}`,
        name: r.title || "Untitled Reminder",
        type: "Reminder",
        owner: "System",
        status: r.status || "pending",
        deadline: r.due_date
          ? new Date(r.due_date).toISOString().slice(0, 10)
          : "",
      }));

      setReminders(reminderData);
    } catch (err) {
      console.error("Error fetching reminders:", err);
    }
  };

  fetchReminders();
}, []);
  // ✅ Combine docs + reminders for unified calendar + summary stats
  const allItems = [...docs, ...reminders];

  // ✅ Dynamic summary metrics (updates whenever docs or reminders change)
  const totalSubmissions = allItems.length;
  const pendingReviews = allItems.filter(
    (d) => d.status === "Pending" || d.status === "Under Review"
  ).length;
  const approvedDocs = allItems.filter((d) => d.status === "Approved").length;
  const complianceScore =
    allItems.length > 0
      ? Math.round((approvedDocs / allItems.length) * 100)
      : 0;

  const upcomingDeadlines = allItems.filter(
    (d) => d.deadline && new Date(d.deadline) >= new Date()
  ).length;

  const scoreColor =
    complianceScore > 80
      ? "bg-green-100 text-green-800"
      : complianceScore >= 50
      ? "bg-yellow-100 text-yellow-800"
      : "bg-red-100 text-red-800";

  // ✅ File upload — sends file to backend
  const handleFileUpload = async (e) => {
    if (USER_ROLE !== "officer") return;
    const files = Array.from(e.target.files);
    setUploadError("");
    if (!files.length) return;

    setUploading(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", files[0]);
      formData.append("name", files[0].name);
      formData.append("department", "Unknown");
      formData.append("owner", "You");
      formData.append("deadline", new Date().toISOString().slice(0, 10));

      const res = await axios.post("/api/compliances-kpis/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (e) =>
          setProgress(Math.round((e.loaded * 100) / e.total)),
      });

      setDocs((prev) => [
        {
          id: res.data.id,
          name: res.data.name || files[0].name,
          type: "Unknown",
          department: res.data.department || "Unknown",
          owner: res.data.owner || "You",
          status: res.data.status || "Pending",
          reviewer: "",
          submitted: new Date().toISOString().slice(0, 10),
          remarks: "",
          attachments: [files[0].name],
          deadline: res.data.deadline
            ? new Date(res.data.deadline).toISOString().slice(0, 10)
            : new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadError(err.response?.data?.error || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  // ✅ Edit/Delete handlers (same)
  const handleEdit = (id) => {
    if (USER_ROLE !== "officer") return;
    const docToEdit = docs.find((d) => d.id === id);
    if (!docToEdit) return;
    const newName = prompt("Edit File Name:", docToEdit.name);
    if (newName && newName.trim() !== "") {
      setDocs((prevDocs) =>
        prevDocs.map((d) => (d.id === id ? { ...d, name: newName } : d))
      );
    }
  };

  const handleDelete = (id) => {
    if (USER_ROLE !== "officer") return;
    if (window.confirm("Are you sure you want to delete this document?")) {
      setDocs((prevDocs) => prevDocs.filter((d) => d.id !== id));
    }
  };

  // ✅ Calendar combined view (docs + reminders)
  const daysInMonth = new Date(
    Number(calendarMonth.split("-")[0]),
    Number(calendarMonth.split("-")[1]),
    0
  ).getDate();

  const calendarDocs = allItems.filter(
    (d) => d.deadline && d.deadline.startsWith(calendarMonth)
  );

  const today = new Date().toISOString().slice(0, 10);

  // ✅ Filters/Search (same)
  const filteredDocs = docs.filter(
    (doc) =>
      (!filters.type || doc.type === filters.type) &&
      (!filters.status || doc.status === filters.status) &&
      (!filters.date || doc.submitted?.startsWith(filters.date)) &&
      (!filters.department || doc.department === filters.department) &&
      (!filters.owner || doc.owner === filters.owner) &&
      (!search || doc.name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-[#013220] p-0 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8 w-full flex items-center justify-between">
          <h1 className="text-3xl font-extrabold text-white mb-2">
            Compliance Management
          </h1>
        </header>

        {/* ✅ FIXED: Summary cards now sync with calendar deadlines */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="glass-card flex flex-col items-center">
            <span className="text-4xl font-extrabold text-black">
              {totalSubmissions}
            </span>
            <span className="text-lg text-black mt-2">Total Submissions</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-4xl font-extrabold text-black">
              {pendingReviews}
            </span>
            <span className="text-lg text-black mt-2">Pending Reviews</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span
              className={`text-4xl font-extrabold px-3 py-1 rounded ${scoreColor}`}
            >
              {complianceScore}%
            </span>
            <span className="text-lg mt-2 text-black">Compliance Score</span>
          </div>
          <div className="glass-card flex flex-col items-center">
            <span className="text-4xl font-extrabold text-black">
              {upcomingDeadlines}
            </span>
            <span className="text-lg text-black mt-2">Upcoming Deadlines</span>
          </div>
        </section>

        {/* ✅ Calendar stays same */}
        <section className="glass-card mb-8">
          <h2 className="text-lg font-bold mb-4 text-black">Compliance Calendar</h2>
          <input
            type="month"
            value={calendarMonth}
            onChange={(e) => {
              setCalendarMonth(e.target.value);
              setSelectedDate("");
            }}
            className="mb-4 border rounded px-3 py-2 bg-white text-black border-gray-300"
          />
          <div className="grid grid-cols-7 gap-2 text-center text-xs">
            {[...Array(daysInMonth)].map((_, i) => {
              const day = String(i + 1).padStart(2, "0");
              const dateStr = `${calendarMonth}-${day}`;
              const docsForDay = calendarDocs.filter((d) => d.deadline === dateStr);
              const isToday = dateStr === today;
              const isOverdue = docsForDay.some(
                (d) => new Date(d.deadline) < new Date(today)
              );
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-16 w-full flex flex-col justify-start items-center rounded border focus:outline-none
                    ${
                      isToday ? "border-green-600 border-2" : ""
                    } 
                    ${
                      docsForDay.length === 0
                        ? "bg-gray-100 border-gray-300 text-gray-600"
                        : isOverdue
                        ? "bg-red-100 border-red-400 text-red-700"
                        : "bg-green-100 border-green-400 text-green-700"
                    }
                    ${
                      selectedDate === dateStr ? "ring-2 ring-green-600" : ""
                    }`}
                >
                  <span className="font-bold">{i + 1}</span>
                  {docsForDay.length > 0 && (
                    <span className="text-[10px] mt-1 font-semibold">
                      {docsForDay.length} deadline
                      {docsForDay.length > 1 ? "s" : ""}
                    </span>
                  )}
                  {isOverdue && (
                    <span className="text-xs text-red-600 font-bold">Overdue</span>
                  )}
                  {isToday && (
                    <span className="text-xs text-green-600 font-bold">Today</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      

        {/* Upload Section */}
        <section className="glass-card mb-6">
          <h2 className="text-lg font-bold mb-3 text-black">Upload Compliance Document</h2>
          <div className="flex items-center gap-4">
            <input
              type="file"
              ref={fileInput}
              accept=".pdf,.xlsx,.xls,.doc,.docx,.zip"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 disabled:opacity-50"
              onClick={() => fileInput.current.click()}
              disabled={uploading || USER_ROLE !== "officer"}
            >
              {uploading ? `Uploading... ${progress}%` : "Upload File"}
            </button>
            {uploadError && <span className="text-red-600 text-sm">{uploadError}</span>}
          </div>
          {uploading && (
            <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </section>

        {/* Remaining Upload, Filters, and Document Table code stays exactly the same */}
        {/* Filters/Search */}
        <section className="flex flex-col md:flex-row gap-4 items-center mb-6">
          <input
            type="text"
            placeholder="Smart search by file name..."
            className="rounded px-3 py-2 border border-gray-300 bg-white text-black"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className="rounded px-3 py-2 border border-gray-300 bg-white text-black"
            value={filters.type}
            onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}
          >
            <option value="">All Regulations</option>
            {REG_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            className="rounded px-3 py-2 border border-gray-300 bg-white text-black"
            value={filters.status}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Under Review">Under Review</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
          </select>
          <select
            className="rounded px-3 py-2 border border-gray-300 bg-white text-black"
            value={filters.department}
            onChange={e => setFilters(f => ({ ...f, department: e.target.value }))}
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <input
            type="date"
            className="rounded px-3 py-2 border border-gray-300 bg-white text-black"
            value={filters.date}
            onChange={e => setFilters(f => ({ ...f, date: e.target.value }))}
          />
        </section>
        {/* Document List */}
        <section className="glass-card">
          <h2 className="text-lg font-bold mb-4 text-black">Submitted Documents</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-black">
                  <th className="p-2 text-left">File Name</th>
                  <th className="p-2 text-left">Type</th>
                  <th className="p-2 text-left">Department</th>
                  <th className="p-2 text-left">Owner</th>
                  <th className="p-2 text-left">Status</th>
                  <th className="p-2 text-left">Reviewer</th>
                  <th className="p-2 text-left">Submitted</th>
                  <th className="p-2 text-left">Deadline</th>
                  <th className="p-2 text-left">Remarks</th>
                  <th className="p-2 text-left">Attachments</th>
                  <th className="p-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDocs.map(doc => (
                  <tr key={doc.id} className="border-b border-gray-200 last:border-b-0">
                    <td className="p-2 text-black">{doc.name}</td>
                    <td className="p-2 text-black">{doc.type}</td>
                    <td className="p-2 text-black">{doc.department}</td>
                    <td className="p-2 text-black">{doc.owner}</td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${STATUS_COLORS[doc.status] || "bg-gray-200 text-gray-700"}`}>
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-2 text-black">{doc.reviewer || <span className="text-gray-500">—</span>}</td>
                    <td className="p-2 text-black">{doc.submitted}</td>
                    <td className="p-2 text-black">{doc.deadline || <span className="text-gray-500">—</span>}</td>
                    <td className="p-2 text-black">{doc.remarks || <span className="text-gray-500">—</span>}</td>
                    <td className="p-2">
                      {doc.attachments && doc.attachments.map((a, i) => (
                        <span key={i} className="inline-block bg-gray-200 rounded px-2 py-1 text-xs text-gray-700 mr-1">{a}</span>
                      ))}
                    </td>
                    <td className="p-2 flex gap-2">
                      <button className="text-blue-600 hover:underline" onClick={() => alert(`Viewing document: ${doc.name}`)}>View</button>
                      <button className="text-green-600 hover:underline" onClick={() => handleEdit(doc.id)} disabled={USER_ROLE !== "officer"}>Edit</button>
                      <button className="text-red-600 hover:underline" onClick={() => handleDelete(doc.id)} disabled={USER_ROLE !== "officer"}>Delete</button>
                    </td>
                  </tr>
                ))}
                {filteredDocs.length === 0 && (
                  <tr>
                    <td colSpan={11} className="text-center text-gray-600 p-4">No documents found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
        {/* ... */}
      </div>

      <style>{`
        .glass-card {
          background: #f8fafc;
          color: #111;
          border-radius: 1.5rem;
          box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
          border: 1px solid rgba(0,0,0,0.08);
          padding: 2rem;
          margin-bottom: 2rem;
          transition: box-shadow 0.3s, transform 0.3s;
        }

        .glass-card:hover {
          box-shadow: 0 12px 40px 0 rgba(34, 197, 94, 0.15);
          transform: translateY(-4px);
          border-color: #22c55e;
        }
      `}</style>
    </div>
  );
}
