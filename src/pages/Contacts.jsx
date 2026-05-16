// src/pages/Contacts.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

export default function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  const [newContact, setNewContact] = useState({
    name: "",
    email: "",
    company: "",
    designation: "",
    linkedin: "",
  });

  const role = localStorage.getItem("role") || "user";
  const username = localStorage.getItem("username") || "";
  const API_BASE = "http://localhost:5000/api";

  const normalizeContact = (row) => ({
    ...row,
    id: row?.id ?? row?.contact_id,
  });

  const fetchContacts = async () => {
    try {
      let url = `${API_BASE}/contacts-kpis`;
      if (role !== "admin") {
        url += `?user=${username}`;
      }
      const res = await axios.get(url);
      const data = Array.isArray(res.data) ? res.data.map(normalizeContact) : [];
      setContacts(data.filter((c) => c.id));
    } catch (err) {
      console.error("Error fetching contacts:", err);
      setContacts([]);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [role, username]);

  const resetForm = () => {
    setNewContact({
      name: "",
      email: "",
      company: "",
      designation: "",
      linkedin: "",
    });
    setEditingContact(null);
    setShowForm(false);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      if (editingContact) {
        const res = await axios.put(`${API_BASE}/contacts-kpis/${editingContact.id}`, {
          ...newContact,
        });
        const updatedContact = normalizeContact(res.data || {});
        setContacts((prev) =>
          prev.map((c) => (c.id === editingContact.id ? updatedContact : c))
        );
      } else {
        const res = await axios.post(`${API_BASE}/contacts-kpis`, { ...newContact });
        const createdContact = normalizeContact(res.data || {});
        setContacts((prev) => [...prev, createdContact].filter((c) => c.id));
      }
      resetForm();
    } catch (err) {
      console.error("Error saving contact:", err.response?.data || err.message);
    }
  };

  const handleEdit = (contact) => {
    setEditingContact(contact);
    setNewContact({
      name: contact.name || "",
      email: contact.email || "",
      company: contact.company || "",
      designation: contact.designation || "",
      linkedin: contact.linkedin || "",
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this contact?")) return;
    try {
      await axios.delete(`${API_BASE}/contacts-kpis/${id}`);
      setContacts((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      if (err?.response?.status === 404) {
        setContacts((prev) => prev.filter((c) => c.id !== id));
        return;
      }
      console.error("Error deleting contact:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#013220] p-6 md:p-8 text-white">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 md:mb-8 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#cbd5e1]">
              CRM Directory
            </p>
            <h1 className="mt-2 text-3xl md:text-4xl font-bold">Contacts</h1>
          </div>

          <button
            onClick={() => {
              setShowForm(true);
              setEditingContact(null);
            }}
            className="bg-[#efedf1] text-[#111] px-4 py-2 rounded-xl font-semibold hover:bg-[#e1dde7] transition"
          >
            Add Contact
          </button>
        </div>

        <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-[#e7e3ea] text-[#334155]">
                <tr>
                  <th className="py-3 px-4 text-left">Name</th>
                  <th className="py-3 px-4 text-left">Email</th>
                  <th className="py-3 px-4 text-left">Company</th>
                  <th className="py-3 px-4 text-left">Designation</th>
                  <th className="py-3 px-4 text-left">LinkedIn</th>
                  <th className="py-3 px-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {contacts.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 px-4 text-center text-[#64748b]">
                      No contacts available.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => (
                    <tr key={c.id} className="border-t border-[#d7dce5] text-[#111]">
                      <td className="py-3 px-4">{c.name}</td>
                      <td className="py-3 px-4">{c.email}</td>
                      <td className="py-3 px-4">{c.company || "N/A"}</td>
                      <td className="py-3 px-4">{c.designation || "N/A"}</td>
                      <td className="py-3 px-4">
                        {c.linkedin ? (
                          <a
                            href={c.linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0369a1] underline"
                          >
                            LinkedIn
                          </a>
                        ) : (
                          "N/A"
                        )}
                      </td>
                      <td className="py-3 px-4 flex gap-2">
                        <button
                          onClick={() => handleEdit(c)}
                          className="bg-[#f59e0b] hover:bg-[#d97706] text-white px-3 py-1 rounded-lg"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3 py-1 rounded-lg"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/55 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-lg">
            <h2 className="text-xl font-bold mb-4 text-[#111]">
              {editingContact ? "Edit Contact" : "Add Contact"}
            </h2>

            <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3">
              <input
                type="text"
                placeholder="Name"
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                className="border border-[#d7dce5] px-3 py-2 rounded-lg text-[#111]"
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={newContact.email}
                onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                className="border border-[#d7dce5] px-3 py-2 rounded-lg text-[#111]"
                required
              />
              <input
                type="text"
                placeholder="Company"
                value={newContact.company}
                onChange={(e) => setNewContact({ ...newContact, company: e.target.value })}
                className="border border-[#d7dce5] px-3 py-2 rounded-lg text-[#111]"
                required
              />
              <input
                type="text"
                placeholder="Designation"
                value={newContact.designation}
                onChange={(e) => setNewContact({ ...newContact, designation: e.target.value })}
                className="border border-[#d7dce5] px-3 py-2 rounded-lg text-[#111]"
              />
              <input
                type="url"
                placeholder="LinkedIn (optional)"
                value={newContact.linkedin}
                onChange={(e) => setNewContact({ ...newContact, linkedin: e.target.value })}
                className="border border-[#d7dce5] px-3 py-2 rounded-lg text-[#111]"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-[#64748b] px-4 py-2 rounded-lg text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-[#16a34a] px-4 py-2 rounded-lg text-white"
                >
                  {editingContact ? "Update" : "Submit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
