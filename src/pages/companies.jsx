// src/pages/companies.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

export default function ActiveCompanies({ search = "" }) {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const role = localStorage.getItem("role") || "user";
  const username = localStorage.getItem("username") || "";

  const fetchContacts = async () => {
    try {
      let url = "/api/contacts";
      if (role !== "admin") {
        url += `?user=${username}`;
      }

      const res = await axios.get(url);
      setContacts(res.data || []);
      setError(null);
    } catch (err) {
      console.error("Fetch error:", err.message);
      setContacts([]);
      setError("Backend not connected. No contacts loaded.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
    const interval = setInterval(fetchContacts, 3000);
    return () => clearInterval(interval);
  }, [role, username]);

  const groupedCompanies = contacts.reduce((acc, contact) => {
    let companyName = contact.company?.trim() || contact.company_name?.trim();
    if (!companyName || companyName === "N/A") {
      companyName = "Company";
    }
    if (!acc[companyName]) acc[companyName] = [];
    acc[companyName].push(contact);
    return acc;
  }, {});

  const companies = Object.entries(groupedCompanies)
    .map(([companyName, companyContacts]) => ({
      companyName,
      contacts: companyContacts,
      industry: companyContacts[0]?.industry || "General",
    }))
    .filter((c) => c.companyName.toLowerCase().includes(search.toLowerCase()));

  const [expandedCard, setExpandedCard] = useState(null);
  const toggleExpand = (name) => {
    setExpandedCard(expandedCard === name ? null : name);
  };

  return (
    <div className="min-h-screen bg-[#013220] p-6 md:p-8 text-white">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 md:mb-8">
          <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#cbd5e1]">
            Company Directory
          </p>
          <h1 className="mt-2 text-3xl md:text-4xl font-bold">Active Companies</h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] px-5 py-4 shadow-sm text-[#111]">
            <p className="text-xs text-[#64748b] uppercase tracking-wide">Companies</p>
            <p className="text-2xl font-bold mt-1 text-[#111]">{companies.length}</p>
          </div>
          <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] px-5 py-4 shadow-sm text-[#111]">
            <p className="text-xs text-[#64748b] uppercase tracking-wide">Contacts</p>
            <p className="text-2xl font-bold mt-1 text-[#111]">{contacts.length}</p>
          </div>
          <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] px-5 py-4 shadow-sm text-[#111]">
            <p className="text-xs text-[#64748b] uppercase tracking-wide">Role View</p>
            <p className="text-2xl font-bold mt-1 capitalize text-[#111]">{role}</p>
          </div>
        </div>

        {loading && (
          <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] p-4 text-[#64748b] shadow-sm">
            Loading companies...
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#fef2f2] border border-[#fecaca] p-4 text-[#991b1b] mb-4">
            {error}
          </div>
        )}

        {companies.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {companies.map((company) => {
              const isExpanded = expandedCard === company.companyName;
              return (
                <div
                  key={company.companyName}
                  className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] shadow-sm overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(company.companyName)}
                    className="w-full text-left px-5 py-4 md:px-6 md:py-5 hover:bg-[#e7e3ea] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-semibold text-[#111]">{company.companyName}</h2>
                        <p className="text-sm text-[#64748b] mt-1">{company.industry}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs uppercase tracking-wide text-[#64748b]">Contacts</p>
                        <p className="text-lg font-bold text-[#111]">{company.contacts.length}</p>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-[#d7dce5] px-5 py-4 md:px-6 md:py-5 bg-[#f7f5f9]">
                      <div className="space-y-4">
                        {company.contacts.map((contact) => (
                          <div
                            key={contact.id || contact.email}
                            className="rounded-xl border border-[#d7dce5] bg-white p-4"
                          >
                            <p className="font-semibold text-[#111]">{contact.name}</p>
                            <p className="text-sm text-[#334155] mt-1">{contact.email}</p>
                            <p className="text-sm text-[#64748b] mt-1">{contact.designation || "N/A"}</p>
                            {contact.linkedin && (
                              <a
                                href={contact.linkedin}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-block mt-2 text-sm font-medium text-[#0369a1] hover:underline"
                              >
                                View LinkedIn
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          !loading && (
            <div className="rounded-2xl bg-[#efedf1] border border-[#d7dce5] p-6 text-[#64748b] shadow-sm">
              No active companies with contacts.
            </div>
          )
        )}
      </div>
    </div>
  );
}
