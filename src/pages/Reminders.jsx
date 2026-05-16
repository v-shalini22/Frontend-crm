/*import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { io } from "socket.io-client";

const socket = io("http://localhost:3001"); // connect to backend

const Reminders = ({ search = "" }) => {
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState({
    title: '',
    dueDate: '',
    status: 'Pending',
    type: 'Report Submission',
  });
  const navigate = useNavigate();

  // Normalize reminder object and format date
  const normalizeReminder = (r) => ({
    ...r,
    reminder_id: Number.parseInt(r.reminder_id ?? r.id, 10),
    due_date: r.due_date?.split('T')[0],
    deadline: r.due_date?.split('T')[0],
  });

  // Save reminders to localStorage
  const saveToLocalStorage = (reminderList) => {
    localStorage.setItem("reminders", JSON.stringify(reminderList));
  };

  // Fetch reminders from backend
  const fetchReminders = async () => {
    try {
      const res = await axios.get("http://localhost:3001/api/reminders-kpis");
      const normalized = res.data.map(normalizeReminder);
      setReminders(normalized);
      saveToLocalStorage(normalized);
    } catch (err) {
      console.error("Error fetching reminders", err);
    }
  };

  useEffect(() => {
    fetchReminders();

    // Socket.IO events for real-time updates
    socket.on("reminderUpdate", (data) => {
      const normalized = data.map(normalizeReminder);
      setReminders(normalized);
      saveToLocalStorage(normalized);
    });

    return () => {
      socket.off("reminderUpdate");
    };
  }, []);

  // Add new reminder
  const handleAddReminder = async () => {
    if (!newReminder.title || !newReminder.dueDate) {
      console.warn("Title and Due Date are required");
      return;
    }

    try {
      const payload = {
        title: newReminder.title,
        due_date: newReminder.dueDate,
        status: newReminder.status,
        type: newReminder.type,
      };

      await axios.post("http://localhost:3001/api/reminders-kpis", payload);

      // Reset input fields
      setNewReminder({
        title: "",
        dueDate: "",
        status: "Pending",
        type: "Report Submission",
      });
      // Live update handled via socket
    } catch (err) {
      console.error("Error adding reminder", err.response?.data || err.message);
    }
  };

  // Delete reminder
  const deleteReminder = async (reminder_id) => {
    if (!reminder_id) return console.error("❌ No reminder ID provided");

    try {
      await axios.delete(`http://localhost:3001/api/reminders-kpis/${reminder_id}`);
      // Live update handled via socket
    } catch (err) {
      console.error("Error deleting reminder", err);
    }
  };

  // Update status
  const updateStatus = async (reminder_id, newStatus) => {
    if (!reminder_id) return console.error("Reminder ID is undefined!");

    try {
      await axios.put(`http://localhost:3001/api/reminders-kpis/${reminder_id}`, { status: newStatus });
      // Live update handled via socket
    } catch (err) {
      console.error("Error updating status", err);
    }
  };

  // Filter reminders by search
  const filteredReminders = reminders.filter(
    r => r.title?.toLowerCase().includes(search.toLowerCase()) ||
         (r.due_date && r.due_date.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#232946]/80 to-[#0f2027]/90 p-8 text-white">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          ← Back to Dashboard
        </button>

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-black-400">Reminders & Notifications</h2>
        </div>

        {/* Summary Cards *}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black">Total</h3>
            <p className="text-2xl">{reminders.length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Pending</h3>
            <p className="text-2xl">{reminders.filter(r => r.status === "Pending").length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Completed</h3>
            <p className="text-2xl">{reminders.filter(r => r.status === "Completed").length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Due Soon</h3>
            <p className="text-2xl">
              {reminders.filter(r => {
                if (!r.due_date) return false;
                const due = new Date(r.due_date);
                const now = new Date();
                return due >= now && (due - now) / (1000 * 60 * 60 * 24) <= 7;
              }).length}
            </p>
          </div>
        </div>

        {/* Add Reminder *}
        <div className="mb-6 glass-card">
          <h3 className="text-lg font-medium mb-2 text-black">Add New Reminder</h3>
          <div className="grid md:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="Reminder Title"
              value={newReminder.title}
              onChange={e => setNewReminder({ ...newReminder, title: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            />
            <input
              type="date"
              value={newReminder.dueDate}
              onChange={e => setNewReminder({ ...newReminder, dueDate: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            />
            <select
              value={newReminder.type}
              onChange={e => setNewReminder({ ...newReminder, type: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            >
              <option>Report Submission</option>
              <option>Compliance Deadline</option>
              <option>Follow-up</option>
              <option>Other</option>
            </select>
            <button
              onClick={handleAddReminder}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Add Reminder
            </button>
          </div>
        </div>

        {/* Reminder Table *}
        <div className="overflow-x-auto glass-card">
          <table className="w-full text-left">
            <thead>
              <tr className="text-black-700 font-semibold">
                <th className="py-2">Title</th>
                <th className="py-2">Due Date</th>
                <th className="py-2">Type</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReminders.map(reminder => (
                <tr key={reminder.reminder_id} className="border-t text-sm">
                  <td className="py-2">{reminder.title}</td>
                  <td className="py-2">{reminder.due_date}</td>
                  <td className="py-2">{reminder.type || "-"}</td>
                  <td className="py-2">
                    <span className={`px-3 py-1 rounded text-black ${
                      reminder.status === "Pending" ? "bg-yellow-500" :
                      reminder.status === "Completed" ? "bg-green-600" : "bg-red-500"
                    }`}>
                      {reminder.status}
                    </span>
                  </td>
                  <td className="py-2 space-x-2">
                    <button
                      onClick={() => updateStatus(reminder.reminder_id, "Completed")}
                      className="text-sm bg-blue-600 text-black px-3 py-1 rounded hover:bg-blue-700"
                    >
                      Mark Done
                    </button>
                    <button
                      onClick={() => deleteReminder(reminder.reminder_id)}
                      className="text-sm bg-red-600 text-black px-3 py-1 rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {filteredReminders.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-8 text-center">
                    <div className="glass-card bg-gradient-to-r from-pink-500/10 to-purple-600/10 text-pink-400 rounded-xl shadow-inner">
                      <span className="text-lg font-semibold">No reminders available.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reminders;*/
// reminder.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import socket from "../socket";   // ✅ FIXED (use central socket)

const Reminders = ({ search = "" }) => {
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState({
    title: '',
    dueDate: '',
    status: 'Pending',
    type: 'Report Submission',
  });
  const navigate = useNavigate();

  const normalizeReminder = (r) => ({
    ...r,
    reminder_id: Number.parseInt(r.reminder_id ?? r.id, 10),
    due_date: r.due_date?.split('T')[0],
    deadline: r.due_date?.split('T')[0],
  });

  const saveToLocalStorage = (reminderList) => {
    localStorage.setItem("reminders", JSON.stringify(reminderList));
  };

  const fetchReminders = async () => {
    try {
      const res = await axios.get("/api/reminders-kpis"); // ✅ relative path
      const normalized = res.data.map(normalizeReminder);
      setReminders(normalized);
      saveToLocalStorage(normalized);
    } catch (err) {
      console.error("Error fetching reminders", err);
    }
  };

  useEffect(() => {
    fetchReminders();

    socket.on("reminderUpdate", (data) => {
      const normalized = data.map(normalizeReminder);
      setReminders(normalized);
      saveToLocalStorage(normalized);
    });

    return () => {
      socket.off("reminderUpdate");
    };
  }, []);

  const handleAddReminder = async () => {
    if (!newReminder.title || !newReminder.dueDate) {
      console.warn("Title and Due Date are required");
      return;
    }

    try {
      // ✅ Convert YYYY-MM-DD → proper timestamp string
      const formattedDate = new Date(newReminder.dueDate).toISOString();

      const payload = {
        title: newReminder.title,
        due_date: formattedDate,   // ✅ send proper timestamp
        status: newReminder.status,
        type: newReminder.type,
      };

      await axios.post("/api/reminders-kpis", payload); // ✅ relative path

      setNewReminder({
        title: "",
        dueDate: "",
        status: "Pending",
        type: "Report Submission",
      });
      await fetchReminders();
    } catch (err) {
      console.error("Error adding reminder", err.response?.data || err.message);
    }
  };

  const deleteReminder = async (reminder_id) => {
    const id = Number.parseInt(reminder_id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return console.error("No valid reminder ID provided");
    }

    try {
      await axios.delete(`/api/reminders-kpis/${id}`);
      const updated = reminders.filter((r) => Number.parseInt(r.reminder_id, 10) !== id);
      setReminders(updated);
      saveToLocalStorage(updated);
      await fetchReminders();
    } catch (err) {
      console.error("Error deleting reminder", err.response?.data || err.message);
    }
  };

  const updateStatus = async (reminder_id, newStatus) => {
    const id = Number.parseInt(reminder_id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return console.error("Reminder ID is invalid");
    }

    try {
      await axios.put(`/api/reminders-kpis/${id}`, { status: newStatus });
      const updated = reminders.map((r) =>
        Number.parseInt(r.reminder_id, 10) === id ? { ...r, status: newStatus } : r
      );
      setReminders(updated);
      saveToLocalStorage(updated);
      await fetchReminders();
    } catch (err) {
      console.error("Error updating status", err.response?.data || err.message);
    }
  };

  const filteredReminders = reminders.filter(
    r => r.title?.toLowerCase().includes(search.toLowerCase()) ||
         (r.due_date && r.due_date.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#232946]/80 to-[#0f2027]/90 p-8 text-white">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
        >
          ← Back to Dashboard
        </button>

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-black-400">Reminders & Notifications</h2>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black">Total</h3>
            <p className="text-2xl">{reminders.length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Pending</h3>
            <p className="text-2xl">{reminders.filter(r => r.status === "Pending").length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Completed</h3>
            <p className="text-2xl">{reminders.filter(r => r.status === "Completed").length}</p>
          </div>
          <div className="glass-card text-center p-4">
            <h3 className="text-lg font-bold text-black-400">Due Soon</h3>
            <p className="text-2xl">
              {reminders.filter(r => {
                if (!r.due_date) return false;
                const due = new Date(r.due_date);
                const now = new Date();
                return due >= now && (due - now) / (1000 * 60 * 60 * 24) <= 7;
              }).length}
            </p>
          </div>
        </div>

        {/* Add Reminder */}
        <div className="mb-6 glass-card">
          <h3 className="text-lg font-medium mb-2 text-black">Add New Reminder</h3>
          <div className="grid md:grid-cols-4 gap-4">
            <input
              type="text"
              placeholder="Reminder Title"
              value={newReminder.title}
              onChange={e => setNewReminder({ ...newReminder, title: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            />
            <input
              type="date"
              value={newReminder.dueDate}
              onChange={e => setNewReminder({ ...newReminder, dueDate: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            />
            <select
              value={newReminder.type}
              onChange={e => setNewReminder({ ...newReminder, type: e.target.value })}
              className="p-2 rounded w-full bg-white/10 text-black border border-purple-700 focus:outline-none"
            >
              <option>Report Submission</option>
              <option>Compliance Deadline</option>
              <option>Follow-up</option>
              <option>Other</option>
            </select>
            <button
              onClick={handleAddReminder}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Add Reminder
            </button>
          </div>
        </div>

        {/* Reminder Table */}
        <div className="overflow-x-auto glass-card">
          <table className="w-full text-left">
            <thead>
              <tr className="text-black-700 font-semibold">
                <th className="py-2">Title</th>
                <th className="py-2">Due Date</th>
                <th className="py-2">Type</th>
                <th className="py-2">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredReminders.map(reminder => (
                <tr key={reminder.reminder_id} className="border-t text-sm">
                  <td className="py-2">{reminder.title}</td>
                  <td className="py-2">{reminder.due_date}</td>
                  <td className="py-2">{reminder.type || "-"}</td>
                  <td className="py-2">
                    <span className={`px-3 py-1 rounded text-black ${
                      reminder.status === "Pending" ? "bg-yellow-500" :
                      reminder.status === "Completed" ? "bg-green-600" : "bg-red-500"
                    }`}>
                      {reminder.status}
                    </span>
                  </td>
                  <td className="py-2 space-x-2">
                    <button
                      onClick={() => updateStatus(reminder.reminder_id, "Completed")}
                      className="text-sm bg-blue-600 text-black px-3 py-1 rounded hover:bg-blue-700"
                    >
                      Mark Done
                    </button>
                    <button
                      onClick={() => deleteReminder(reminder.reminder_id)}
                      className="text-sm bg-red-600 text-black px-3 py-1 rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                
                </tr>
              ))}
              {filteredReminders.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-8 text-center">
                    <div className="glass-card bg-gradient-to-r from-pink-500/10 to-purple-600/10 text-pink-400 rounded-xl shadow-inner">
                      <span className="text-lg font-semibold">No reminders available.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reminders;
 
