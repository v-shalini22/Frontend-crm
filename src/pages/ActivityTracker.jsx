// client/src/pages/ActivityTracker.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";

export default function ActivityTracker() {
  const [activities, setActivities] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [newActivity, setNewActivity] = useState({
    type: "Meeting",
    title: "",
    notes: "",
    outcome: "",
  });
  const [newReminder, setNewReminder] = useState({ task: "", due: "" });

  const API_BASE = "/api";

  // 🔹 Fetch Activities (✅ Fixed route)
  const fetchActivities = async () => {
    try {
      const res = await axios.get(`${API_BASE}/activity-kpis`);
      console.log("📥 Activities from backend:", res.data);
      setActivities(res.data);
      localStorage.setItem("activities", JSON.stringify(res.data));
    } catch (err) {
      console.error("⚠️ Backend down, loading activities from localStorage");
      const stored = localStorage.getItem("activities");
      if (stored) setActivities(JSON.parse(stored));
    }
  };

  // 🔹 Fetch Reminders
  const fetchReminders = async () => {
    try {
      const res = await axios.get(`${API_BASE}/reminders-kpis`);
      console.log("📌 Reminders from backend:", res.data);
      setReminders(res.data);
      localStorage.setItem("reminders", JSON.stringify(res.data));
    } catch (err) {
      console.error("⚠️ Backend down, loading reminders from localStorage");
      const stored = localStorage.getItem("reminders");
      if (stored) {
        const parsed = JSON.parse(stored);
        console.log("📌 Reminders from localStorage:", parsed);
        setReminders(parsed);
      }
    }
  };

  useEffect(() => {
    fetchActivities();
    fetchReminders();
  }, []);

  // 🔹 Add Activity (✅ Fixed route)
  const handleAddActivity = async () => {
    if (!newActivity.title || !newActivity.notes) return;

    try {
      await axios.post(`${API_BASE}/activity-kpis`, newActivity);
      await fetchActivities();
    } catch (err) {
      console.error("❌ Backend insert failed, saving activity locally:", err);
      const localActivity = {
        ...newActivity,
        id: Date.now(),
        created_at: new Date().toISOString(),
      };
      const updated = [localActivity, ...activities];
      setActivities(updated);
      localStorage.setItem("activities", JSON.stringify(updated));
    }

    setNewActivity({ type: "Meeting", title: "", notes: "", outcome: "" });
  };

  // 🔹 Add Reminder
  const handleAddReminder = async () => {
    if (!newReminder.task || !newReminder.due) return;

    try {
      await axios.post(`${API_BASE}/reminders-kpis`, {
        title: newReminder.task,
        due_date: newReminder.due,
        status: "Pending",
      });
      await fetchReminders();
    } catch (err) {
      console.error("❌ Backend insert failed, saving reminder locally:", err);
      const localRem = {
        id: Date.now(),
        title: newReminder.task,
        due_date: newReminder.due,
        status: "Pending",
      };
      const updated = [localRem, ...reminders];
      setReminders(updated);
      localStorage.setItem("reminders", JSON.stringify(updated));
    }

    setNewReminder({ task: "", due: "" });
  };

  // 🔹 Delete Reminder
  const handleDeleteReminder = async (id) => {
    if (!id) {
      console.error("❌ Reminder ID missing, cannot delete.");
      return;
    }

    try {
      await axios.delete(`${API_BASE}/reminders-kpis/${id}`);
      await fetchReminders();
    } catch (err) {
      console.error("⚠️ Backend delete failed, removing locally:", err);
      const updated = reminders.filter((r) => (r.id || r.reminder_id) !== id);
      setReminders(updated);
      localStorage.setItem("reminders", JSON.stringify(updated));
    }
  };

  // ✅ 🔹 Delete Activity (✅ Fixed route + immediate UI update)
  const handleDeleteActivity = async (id) => {
    if (!id) {
      console.error("❌ Activity ID missing, cannot delete.");
      return;
    }

    console.log("🧩 Deleting activity ID:", id);

    // Optimistic local delete
    setActivities((prev) => {
      const updated = prev.filter((a) => (a.id || a.activity_id) !== id);
      localStorage.setItem("activities", JSON.stringify(updated));
      return updated;
    });

    try {
      const res = await axios.delete(`${API_BASE}/activity-kpis/${id}`);
      console.log("✅ Backend delete response:", res.data);
      await fetchActivities();
    } catch (err) {
      console.error("⚠️ Backend delete failed:", err);
    }
  };

  return (
    <div className="p-6 bg-gray-900 text-white min-h-screen">
      <h1 className="text-2xl font-bold mb-6">📝 Activity Tracker</h1>

      {/* Add Activity */}
      <section className="mb-8">
        <h2 className="text-xl mb-2">Log Activity</h2>
        <div className="flex gap-2 mb-2">
          <select
            value={newActivity.type}
            onChange={(e) =>
              setNewActivity((a) => ({ ...a, type: e.target.value }))
            }
            className="text-black p-2 rounded"
          >
            <option>Meeting</option>
            <option>Call</option>
            <option>Email</option>
            <option>Task</option>
          </select>
          <input
            type="text"
            placeholder="Title"
            value={newActivity.title}
            onChange={(e) =>
              setNewActivity((a) => ({ ...a, title: e.target.value }))
            }
            className="text-black p-2 rounded flex-1"
          />
        </div>
        <textarea
          placeholder="Notes"
          value={newActivity.notes}
          onChange={(e) =>
            setNewActivity((a) => ({ ...a, notes: e.target.value }))
          }
          className="text-black p-2 rounded w-full mb-2"
        />
        <input
          type="text"
          placeholder="Outcome"
          value={newActivity.outcome}
          onChange={(e) =>
            setNewActivity((a) => ({ ...a, outcome: e.target.value }))
          }
          className="text-black p-2 rounded w-full mb-2"
        />
        <button
          onClick={handleAddActivity}
          className="bg-blue-600 px-4 py-2 rounded"
        >
          ➕ Add Activity
        </button>
      </section>

      {/* Activity List */}
      <section className="mb-8">
        <h2 className="text-xl mb-2">Activity Timeline</h2>
        {activities.length === 0 ? (
          <p>No activities logged yet.</p>
        ) : (
          activities.map((a) => (
            <div
              key={a.id || a.activity_id}
              className="bg-gray-800 p-3 rounded mb-2 flex justify-between items-start"
            >
              <div>
                <strong>
                  {a.type}: {a.title}
                </strong>
                <p>{a.notes}</p>
                {a.outcome && (
                  <p>
                    <em>Outcome: {a.outcome}</em>
                  </p>
                )}
                <small>
                  {a.created_at
                    ? new Date(a.created_at).toLocaleString()
                    : "No date"}
                </small>
              </div>
              {/* ✅ Delete Button */}
              <button
                onClick={() => handleDeleteActivity(a.id || a.activity_id)}
                className="bg-red-600 px-3 py-1 rounded text-sm ml-2"
              >
                ❌ Delete
              </button>
            </div>
          ))
        )}
      </section>

      {/* Reminders */}
      <section>
        <h2 className="text-xl mb-2">Reminders</h2>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            placeholder="Task"
            value={newReminder.task}
            onChange={(e) =>
              setNewReminder((r) => ({ ...r, task: e.target.value }))
            }
            className="text-black p-2 rounded flex-1"
          />
          <input
            type="date"
            value={newReminder.due}
            onChange={(e) =>
              setNewReminder((r) => ({ ...r, due: e.target.value }))
            }
            className="text-black p-2 rounded"
          />
          <button
            onClick={handleAddReminder}
            className="bg-green-600 px-4 py-2 rounded"
          >
            ➕ Add Reminder
          </button>
        </div>
        {reminders.length === 0 ? (
          <p>No reminders set.</p>
        ) : (
          reminders.map((r) => (
            <div
              key={r.id}
              className="bg-gray-800 p-3 rounded mb-2 flex justify-between items-center"
            >
              <div>
                <span>
                  {r.title} (Due: {r.due_date})
                </span>
                <span className="ml-2 text-sm">[{r.status}]</span>
              </div>
              <button
                onClick={() => handleDeleteReminder(r.id || r.reminder_id)}
                className="bg-red-600 px-3 py-1 rounded text-sm"
              >
                ❌ Delete
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
