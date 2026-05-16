// leadpipeline.jsx
import React, { useState, useEffect } from "react";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import confetti from "canvas-confetti";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";

// Statuses and their color tags
const STATUS = [
  { key: "lead", label: "Lead", color: "bg-yellow-400", icon: "🟡" },
  { key: "contacted", label: "Contacted", color: "bg-blue-400", icon: "🔵" },
  { key: "client", label: "Client", color: "bg-green-400", icon: "🟢" },
  { key: "archived", label: "Archived", color: "bg-red-400", icon: "🔴" },
];

// Sample users for assignment
const USERS = ["Evan Morales", "Kenneth Osborne", "Ava Carter"];

// Helper to ensure all fields are filled
const sanitizeLead = (lead) => ({
  id: lead.id || Date.now(),
  name: lead.name || "Unknown Name",
  email: lead.email || "Not Provided",
  phone: lead.phone || "Not Provided",
  owner: lead.owner || "Unassigned",
  details: lead.details || "No details provided",
  status: lead.status || "lead",
});

export default function LeadPipeline() {
  const [pipeline, setPipeline] = useState({
    lead: [],
    contacted: [],
    client: [],
    archived: [],
  });

  const [assignModal, setAssignModal] = useState({ open: false, card: null, status: null });
  const [drawer, setDrawer] = useState({ open: false, card: null, status: null });
  const [customStages, setCustomStages] = useState(STATUS);
  const [leadsData, setLeads] = useState([]);
  const [usersToDivide, setUsersToDivide] = useState(USERS);
  const [isFinalAssigned, setIsFinalAssigned] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewLeadForm, setShowNewLeadForm] = useState(false);
  const [newLead, setNewLead] = useState({
    firstName: "",
    middleName: "",
    lastName: "",
    email: "",
    phone: "",
    title: "",
    additionalInfo: "",
    description: "",
  });

  const [allLeads, setAllLeads] = useState([]);
  const [readLeads, setReadLeads] = useState([]);
  const [filter, setFilter] = useState("all");

  const navigate = useNavigate();
  const role = localStorage.getItem("adminRole") ? "admin" : localStorage.getItem("userRole") || "user";
  const username = localStorage.getItem("adminUsername") || localStorage.getItem("userUsername") || "Guest";

  const API = "http://localhost:5000/api/lead-pipeline-kpis";

  // Fetch leads
  useEffect(() => {
    const fetchLeads = async () => {
      try {
        const res = await fetch(API);
        const data = await res.json();
        const sanitized = data.map(sanitizeLead);

        setAllLeads(sanitized);
        setLeads(sanitized);

        const grouped = {
          lead: sanitized.filter((l) => l.status === "lead"),
          contacted: sanitized.filter((l) => l.status === "contacted"),
          client: sanitized.filter((l) => l.status === "client"),
          archived: sanitized.filter((l) => l.status === "archived"),
        };
        setPipeline(grouped);
      } catch (err) {
        console.error("Failed to fetch leads:", err);
      }
    };
    fetchLeads();
  }, []);

  // File Upload
 /*async function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (!jsonData.length) {
        alert("Excel file is empty");
        return;
      }

      const res = await fetch("http://localhost:3001/api/leads/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: jsonData }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const result = await res.json();

      // ✅ After upload, fetch all leads again from backend
      const leadsRes = await fetch("http://localhost:3001/api/leads");
      const allLeadsData = await leadsRes.json();

      const sanitized = allLeadsData.map(sanitizeLead);
      setAllLeads(sanitized);
      setLeads(sanitized);

      const grouped = {
        lead: sanitized.filter((l) => l.status === "lead"),
        contacted: sanitized.filter((l) => l.status === "contacted"),
        client: sanitized.filter((l) => l.status === "client"),
        archived: sanitized.filter((l) => l.status === "archived"),
      };
      setPipeline(grouped);

      alert(`✅ Uploaded ${result?.data?.length || 0} leads`);
    } catch (err) {
      console.error("Upload failed:", err);
      alert("❌ Upload failed: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}*/
async function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async (evt) => {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: "array" });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (!jsonData.length) {
        alert("Excel file is empty");
        return;
      }

      const res = await fetch(`${API}/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: jsonData }),
      });

      if (!res.ok) throw new Error(`Server error: ${res.status}`);

      const result = await res.json();
      console.log("Upload response:", result);

      if (result?.data?.length) {
        // ✅ Use only real data from Excel
        const uploadedLeads = result.data.map((lead, idx) =>
          sanitizeLead({
            ...lead,
            id: lead.id || `${Date.now()}-${idx}`,
            status: "lead", // put into lead column
          })
        );

        // ✅ Merge with existing leads
        const updated = [...allLeads, ...uploadedLeads];
        setAllLeads(updated);
        setLeads(updated);

        // ✅ Update pipeline so they render
        const grouped = {
          lead: updated.filter((l) => l.status === "lead"),
          contacted: updated.filter((l) => l.status === "contacted"),
          client: updated.filter((l) => l.status === "client"),
          archived: updated.filter((l) => l.status === "archived"),
        };
        setPipeline(grouped);

        alert(`✅ Uploaded ${result.data.length} leads`);
      } else {
        alert("❌ No leads returned from server");
      }
    } catch (err) {
      console.error("Upload failed:", err);
      alert("❌ Upload failed: " + err.message);
    }
  };
  reader.readAsArrayBuffer(file);
}



  function onDragEnd(result) {
    const { source, destination } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceList = Array.from(pipeline[source.droppableId] || []);
    const destList = Array.from(pipeline[destination.droppableId] || []);
    const [moved] = sourceList.splice(source.index, 1);
    if (!moved.owner) moved.owner = username;
    destList.splice(destination.index, 0, moved);

    setPipeline({ ...pipeline, [source.droppableId]: sourceList, [destination.droppableId]: destList });

    fetch(`${API}/${moved.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: destination.droppableId }),
    }).catch((err) => console.error("Failed to update lead status:", err));

    if (destination.droppableId === "client") {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      const audio = new Audio("https://assets.mixkit.co/sfx/preview/mixkit-bell-notification-933.mp3");
      audio.play();
    }
  }

  function assignOwner(user) {
    const { card, status } = assignModal;
    setPipeline((prev) => ({
      ...prev,
      [status]: prev[status].map((c) => (c.id === card.id ? { ...c, owner: user } : c)),
    }));
    setAssignModal({ open: false, card: null, status: null });

    fetch(`${API}/${card.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ owner: user }),
    }).catch((err) => console.error("Failed to update owner:", err));
  }

  function divideLeads() {
    if (!leadsData.length || !usersToDivide.length) return;
    const divided = leadsData.map((lead, idx) => ({ ...lead, owner: usersToDivide[idx % usersToDivide.length] }));
    setLeads(divided);
  }

  function handleFinalAssign() {
    setIsFinalAssigned(true);
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  }

  function addStage() {
    const newKey = `custom${customStages.length}`;
    setCustomStages([...customStages, { key: newKey, label: "New Stage", color: "bg-purple-400", icon: "🟣" }]);
    setPipeline({ ...pipeline, [newKey]: [] });
  }

  /*async function handleViewLead(card, status) {
    try {
      const res = await fetch(`/api/leads/${card.id}`);
      if (!res.ok) throw new Error("Failed to fetch lead");

      const fullLead = await res.json();
      setReadLeads(prev => [...prev, fullLead.id]);

      setDrawer({
        open: true,
        card: {
          id: fullLead.id,
          name: fullLead.name || "Unknown Name",
          email: fullLead.email || "Not Provided",
          phone: fullLead.phone || "Not Provided",
          owner: fullLead.owner || "Unassigned",
          details: fullLead.details || "No details provided",
        },
        status,
      });
    } catch (err) {
      console.error("Failed to fetch lead details:", err);
      setDrawer({
        open: true,
        card: {
          id: card.id,
          name: card.name,
          email: card.email || "Not Provided",
          phone: card.phone || "Not Provided",
          owner: card.owner || "Unassigned",
          details: card.details || "No details provided",
        },
        status,
      });
    }
  }*/
 async function handleViewLead(card, status) {
  try {
    // Fetch the latest lead data from backend
    const res = await fetch(`${API}/${card.id}`);
    if (!res.ok) throw new Error(`Failed to fetch lead with id ${card.id}`);

    const fullLead = await res.json();

    // Mark this lead as read
    setReadLeads((prev) => {
      if (!prev.includes(fullLead.id)) return [...prev, fullLead.id];
      return prev;
    });

    // Open the drawer with full lead details
    setDrawer({
      open: true,
      card: {
        id: fullLead.id,
        name: fullLead.name || "Unknown Name",
        email: fullLead.email || "Not Provided",
        phone: fullLead.phone || "Not Provided",
        owner: fullLead.owner || "Unassigned",
        details: fullLead.details || "No details provided",
      },
      status,
    });
  } catch (err) {
    console.error("Failed to fetch lead details:", err);

    // Fallback to local card data if fetch fails
    setDrawer({
      open: true,
      card: {
        id: card.id,
        name: card.name || "Unknown Name",
        email: card.email || "Not Provided",
        phone: card.phone || "Not Provided",
        owner: card.owner || "Unassigned",
        details: card.details || "No details provided",
      },
      status,
    });
  }
}


  function closeDrawer() {
    setDrawer({ open: false, card: null, status: null });
  }

  // ✅ Updated handleAddNewLead with correct fetch to backend
  function handleAddNewLead(e) {
    e.preventDefault();
    const { firstName, lastName, email, phone, title } = newLead;

    if (!firstName || !lastName || !email || !phone || !title) {
      alert("Please fill all mandatory (*) fields.");
      return;
    }

    const newCard = sanitizeLead({
      name: `${newLead.firstName} ${newLead.middleName} ${newLead.lastName}`,
      owner: username,
      details: `${newLead.title} - ${newLead.additionalInfo || ""} | ${newLead.description || ""}`,
      email: newLead.email,
      phone: newLead.phone,
      status: "lead",
    });

    fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newCard),
    })
      .then((res) => res.json())
      .then((saved) => {
        const sanitized = sanitizeLead(saved);
        setPipeline((prev) => ({ ...prev, lead: [...prev.lead, sanitized] }));
        setAllLeads((prev) => [...prev, sanitized]);
        alert("✅ Lead added successfully!");
      })
      .catch((err) => console.error("Failed to add new lead:", err));

    setNewLead({
      firstName: "",
      middleName: "",
      lastName: "",
      email: "",
      phone: "",
      title: "",
      additionalInfo: "",
      description: "",
    });
    setShowNewLeadForm(false);
  }

  // Derived Categories
  const unreadLeads = allLeads.filter((lead) => !readLeads.includes(lead.id));
  const readOnlyLeads = allLeads.filter((lead) => readLeads.includes(lead.id));
  const recentLeads = [...allLeads].slice(-5);
  const lastRecentLead = allLeads[allLeads.length - 1] || null;

  function getFilteredPipeline() {
    if (filter === "all") return pipeline;
    let filtered = { lead: [], contacted: [], client: [], archived: [] };
    if (filter === "unread") allLeads.forEach((lead) => { if (!readLeads.includes(lead.id)) filtered.lead.push(lead); });
    else if (filter === "read") allLeads.forEach((lead) => { if (readLeads.includes(lead.id)) filtered.lead.push(lead); });
    else if (filter === "recent") filtered.lead = recentLeads;
    else if (filter === "last") if (lastRecentLead) filtered.lead = [lastRecentLead];
    return filtered;
  }

  const displayedPipeline = getFilteredPipeline();

  const updateLeadStatus = async (lead, newStatus) => {
  try {
    const res = await fetch(`${API}/${lead.id}/status`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });

    if (!res.ok) throw new Error("Failed to update status");
    const updatedLead = await res.json();

    setPipeline((prev) => {
      const newPipeline = { ...prev };
      newPipeline[lead.status] = newPipeline[lead.status].filter((l) => l.id !== lead.id);
      newPipeline[newStatus] = [...newPipeline[newStatus], updatedLead];
      return newPipeline;
    });
  } catch (err) {
    console.error("Error updating lead status:", err);
  }
};

  // Add Delete Lead
  const deleteLead = (lead) => {
    if (!window.confirm(`Are you sure you want to delete ${lead.name}?`)) return;

    fetch(`${API}/${lead.id}`, { method: "DELETE" })
      .then(() => {
        setPipeline((prev) => {
          const newPipeline = { ...prev };
          newPipeline[lead.status] = newPipeline[lead.status].filter((l) => l.id !== lead.id);
          return newPipeline;
        });
        setAllLeads((prev) => prev.filter((l) => l.id !== lead.id));
      })
      .catch((err) => console.error("Failed to delete lead:", err));
  };
  //const displayedPipeline = getFilteredPipeline();
  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#232946]/80 to-[#0f2027]/90 p-8 text-white">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">Lead Status Pipeline</h2>
        <div className="flex gap-4 items-center">
          {role === "admin" && (
            <>
              <label className="flex flex-col items-center justify-center cursor-pointer w-40 h-12">
                <input type="file" accept=".xlsx, .xls" onChange={handleFileUpload} className="hidden" id="upload-leads" />
                <span onClick={() => document.getElementById("upload-leads").click()} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded shadow font-bold">Upload Excel</span>
              </label>
              <button onClick={() => setShowNewLeadForm(!showNewLeadForm)} className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded shadow font-bold">
                {showNewLeadForm ? "Close Form" : "New Lead"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* New Lead Form */}
      {showNewLeadForm && (
        <div className="bg-gray-900 p-4 rounded mb-6 shadow">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input placeholder="First Name" value={newLead.firstName} onChange={(e) => setNewLead({ ...newLead, firstName: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Middle Name" value={newLead.middleName} onChange={(e) => setNewLead({ ...newLead, middleName: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Last Name" value={newLead.lastName} onChange={(e) => setNewLead({ ...newLead, lastName: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Email" value={newLead.email} onChange={(e) => setNewLead({ ...newLead, email: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Phone" value={newLead.phone} onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Title" value={newLead.title} onChange={(e) => setNewLead({ ...newLead, title: e.target.value })} className="p-2 rounded text-black" />
            <input placeholder="Additional Info" value={newLead.additionalInfo} onChange={(e) => setNewLead({ ...newLead, additionalInfo: e.target.value })} className="p-2 rounded text-black" />
            <textarea placeholder="Description" value={newLead.description} onChange={(e) => setNewLead({ ...newLead, description: e.target.value })} className="p-2 rounded text-black col-span-2" />
          </div>
        <button
  className="bg-green-600 mt-2 px-4 py-2 rounded shadow font-bold"
  onClick={handleAddNewLead} // ← attach the handler
>
  Submit Lead
</button>
        </div>
      )}

      {/* Pipeline */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {customStages.map((status) => (
            <Droppable key={status.key} droppableId={status.key}>
              {(provided) => (
                <div ref={provided.innerRef} {...provided.droppableProps} className={`p-4 rounded shadow min-h-[200px] ${status.color}`}>
                  <h4 className="font-bold mb-2 flex items-center gap-2">
                    <span>{status.icon}</span> {status.label}
                  </h4>

                  {displayedPipeline[status.key]?.map((lead, index) => (
                    <Draggable key={lead.id} draggableId={String(lead.id)} index={index}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="bg-gray-800 text-white p-2 rounded mb-2 shadow"
                        >
                          <div className="flex justify-between items-center">
                            <span className="cursor-pointer underline" onClick={() => handleViewLead(lead, status.key)}>
                              {lead.name}
                            </span>
                            <div className="flex gap-1">
                              {status.key === "lead" && (
                                <button
                                  className="bg-blue-500 px-2 py-1 rounded text-xs"
                                  onClick={(e) => { e.stopPropagation(); updateLeadStatus(lead, "contacted"); }}
                                >
                                  Contact
                                </button>
                              )}
                              {status.key === "contacted" && (
                                <button
                                  className="bg-green-500 px-2 py-1 rounded text-xs"
                                  onClick={(e) => { e.stopPropagation(); updateLeadStatus(lead, "client"); }}
                                >
                                  Client
                                </button>
                              )}
                              {status.key === "client" && (
                                <button
                                  className="bg-red-500 px-2 py-1 rounded text-xs"
                                  onClick={(e) => { e.stopPropagation(); updateLeadStatus(lead, "archived"); }}
                                >
                                  Archive
                                </button>
                              )}
                              <button
                                className="bg-gray-600 px-2 py-1 rounded text-xs"
                                onClick={(e) => { e.stopPropagation(); deleteLead(lead); }}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>

      {/* Drawer */}
      {drawer.open && drawer.card && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-end">
          <div className="bg-gray-900 w-96 p-4 text-white">
            <h3 className="font-bold text-xl mb-2">{drawer.card.name}</h3>
            <p>Email: {drawer.card.email}</p>
            <p>Phone: {drawer.card.phone}</p>
            <p>Owner: {drawer.card.owner}</p>
            <p>Details: {drawer.card.details}</p>
            <button className="mt-2 bg-red-600 px-3 py-1 rounded" onClick={closeDrawer}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export const getMarketingLeadsCount = (leadsData) => {
  if (!leadsData) return 0;
  return leadsData.filter((lead) => lead.status === "Marketing").length;
};