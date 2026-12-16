"use client";

import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/layout/navbar";
import { CopyButton } from "@/components/ui/copy-button";
import { executeGraphQL } from "@/lib/graphql/client";
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
} from "@/lib/validation/request.schema";
import type {
  DashboardSummary,
  PaginatedRequests,
  RequestPriority,
  RequestStatus,
  ServiceRequest,
} from "@/types/request";

const DASHBOARD_QUERY = `
  query DashboardData($filter: RequestsFilterInput) {
    dashboardSummary {
      total
      newCount
      inReviewCount
      inProgressCount
      resolvedCount
      closedCount
      byPriority {
        low
        normal
        high
        urgent
      }
    }
    requests(filter: $filter) {
      total
      page
      pageSize
      totalPages
      items {
        requestId
        fullName
        email
        company
        serviceCategory
        subject
        description
        priority
        status
        createdAt
        updatedAt
        internalNotes
        statusHistory {
          status
          changedAt
          changedBy
          note
        }
      }
    }
  }
`;

const UPDATE_STATUS_MUTATION = `
  mutation UpdateStatus($requestId: String!, $status: RequestStatus!) {
    updateRequestStatus(requestId: $requestId, status: $status) {
      requestId
      status
      updatedAt
    }
  }
`;

const UPDATE_PRIORITY_MUTATION = `
  mutation UpdatePriority($requestId: String!, $priority: RequestPriority!) {
    updateRequestPriority(requestId: $requestId, priority: $priority) {
      requestId
      priority
      updatedAt
    }
  }
`;

const ADD_NOTE_MUTATION = `
  mutation AddNote($requestId: String!, $note: String!) {
    addInternalNote(requestId: $requestId, note: $note) {
      requestId
      internalNotes
      updatedAt
    }
  }
`;

const controlClass =
  "rounded-lg border-2 border-[#475569] bg-white px-3 py-2 text-sm font-medium text-[#0A1128] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30";

const inlineSelectClass =
  "rounded-md border-2 border-[#475569] bg-white px-2 py-1 text-xs font-bold text-[#0A1128] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30";

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [requestsPage, setRequestsPage] = useState<PaginatedRequests | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [noteInput, setNoteInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected: ServiceRequest | null =
    requestsPage?.items.find((item) => item.requestId === selectedId) ?? null;

  const loadData = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await executeGraphQL<{
        dashboardSummary: DashboardSummary;
        requests: PaginatedRequests;
      }>(DASHBOARD_QUERY, {
        filter: {
          search: search || undefined,
          status: (statusFilter as RequestStatus) || undefined,
          page,
          pageSize: 10,
        },
      });
      setSummary(data.dashboardSummary);
      setRequestsPage(data.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleStatusChange(requestId: string, status: RequestStatus) {
    setError(null);
    try {
      await executeGraphQL(UPDATE_STATUS_MUTATION, { requestId, status });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  async function handlePriorityChange(requestId: string, priority: RequestPriority) {
    setError(null);
    try {
      await executeGraphQL(UPDATE_PRIORITY_MUTATION, { requestId, priority });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update priority.");
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !noteInput.trim()) return;
    setError(null);
    setSavingNote(true);
    try {
      await executeGraphQL(ADD_NOTE_MUTATION, {
        requestId: selected.requestId,
        note: noteInput.trim(),
      });
      setNoteInput("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0A1128]">
      <Navbar active="dashboard" />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0A1128]">FlowDesk Operations</h1>
            <p className="text-sm text-[#334155]">
              Manage incoming service requests, priorities, and internal audit notes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label htmlFor="dashboard-search" className="sr-only">
              Search requests
            </label>
            <input
              id="dashboard-search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search ID, name, company..."
              className={controlClass}
            />
            <label htmlFor="dashboard-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="dashboard-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className={controlClass}
            >
              <option value="">All Statuses</option>
              {REQUEST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="rounded-lg border-2 border-[#991B1B] bg-red-50 p-3.5 text-sm font-semibold text-[#7F1D1D]"
          >
            {error}
          </div>
        )}

        {summary && (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Total Requests", value: summary.total },
                { label: "New", value: summary.newCount },
                { label: "In Progress", value: summary.inProgressCount },
                { label: "Resolved", value: summary.resolvedCount },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                    {card.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-[#0A1128]">{card.value}</p>
                </div>
              ))}
            </section>

            <section className="rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                Priority Overview
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-4">
                {(
                  [
                    { label: "URGENT", count: summary.byPriority.urgent, bar: "bg-[#991B1B]" },
                    { label: "HIGH", count: summary.byPriority.high, bar: "bg-[#9A3412]" },
                    { label: "NORMAL", count: summary.byPriority.normal, bar: "bg-[#1E40AF]" },
                    { label: "LOW", count: summary.byPriority.low, bar: "bg-[#334155]" },
                  ] as const
                ).map((item) => {
                  const pct =
                    summary.total > 0 ? Math.round((item.count / summary.total) * 100) : 0;
                  return (
                    <div key={item.label}>
                      <div className="flex justify-between text-xs font-bold text-[#0A1128]">
                        <span>{item.label}</span>
                        <span>
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full ${item.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="overflow-x-auto rounded-xl border-2 border-slate-300 bg-white shadow-sm lg:col-span-2">
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-slate-300 bg-slate-100 text-xs font-bold uppercase tracking-wider text-[#0A1128]">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading && !requestsPage ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center font-semibold text-[#334155]">
                      Loading requests...
                    </td>
                  </tr>
                ) : requestsPage?.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center font-semibold text-[#334155]">
                      No requests match the current filter.
                    </td>
                  </tr>
                ) : (
                  requestsPage?.items.map((item) => {
                    const isSelected = item.requestId === selectedId;
                    return (
                      <tr
                        key={item.requestId}
                        onClick={() => setSelectedId(item.requestId)}
                        className={`cursor-pointer transition ${
                          isSelected ? "bg-blue-50" : "hover:bg-slate-100"
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#1E40AF]">
                          {item.requestId}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0A1128]">{item.fullName}</p>
                          <p className="text-xs font-medium text-[#334155]">
                            {item.company || "Individual"}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0A1128]">
                          {item.subject}
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Priority for ${item.requestId}`}
                            value={item.priority}
                            onChange={(e) =>
                              void handlePriorityChange(
                                item.requestId,
                                e.target.value as RequestPriority
                              )
                            }
                            className="rounded-md border-2 border-[#475569] bg-white px-2 py-1 text-xs font-bold text-[#0A1128] [color-scheme:light] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                          >
                            {REQUEST_PRIORITIES.map((p) => (
                              <option key={p} value={p} className="bg-white text-[#0A1128]">
                                {p}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <select
                            aria-label={`Status for ${item.requestId}`}
                            value={item.status}
                            onChange={(e) =>
                              void handleStatusChange(
                                item.requestId,
                                e.target.value as RequestStatus
                              )
                            }
                            className="rounded-md border-2 border-[#475569] bg-white px-2 py-1 text-xs font-bold text-[#0A1128] [color-scheme:light] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                          >
                            {REQUEST_STATUSES.map((s) => (
                              <option key={s} value={s} className="bg-white text-[#0A1128]">
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {requestsPage && (
              <div className="flex items-center justify-between border-t-2 border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-[#0A1128]">
                <span>
                  Page {requestsPage.page} of {requestsPage.totalPages} ({requestsPage.total}{" "}
                  total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-md border-2 border-[#0A1128] bg-white px-3 py-1 font-bold text-[#0A1128] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= requestsPage.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-md border-2 border-[#0A1128] bg-white px-3 py-1 font-bold text-[#0A1128] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>

          <aside className="rounded-xl border-2 border-slate-300 bg-white p-5 shadow-sm">
            {selected ? (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-[#1E40AF]">
                      {selected.requestId}
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#0A1128]">
                      {selected.subject}
                    </h2>
                    <p className="text-xs font-medium text-[#334155]">
                      {selected.fullName} ({selected.email})
                    </p>
                  </div>
                  <CopyButton value={selected.requestId} label="Copy ID" compact />
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                    Description
                  </h3>
                  <p className="mt-1.5 whitespace-pre-wrap rounded-lg border border-slate-300 bg-[#F8FAFC] p-3 text-sm text-[#0A1128]">
                    {selected.description}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                    Internal Notes
                  </h3>
                  <pre className="mt-1.5 whitespace-pre-wrap rounded-lg border border-slate-300 bg-[#F8FAFC] p-3 font-sans text-xs font-medium text-[#0A1128]">
                    {selected.internalNotes || "No internal notes yet."}
                  </pre>
                  <form onSubmit={handleAddNote} className="mt-2.5 flex gap-2">
                    <label htmlFor="internal-note-input" className="sr-only">
                      Add internal note
                    </label>
                    <input
                      id="internal-note-input"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add internal note..."
                      className="flex-1 rounded-lg border-2 border-[#475569] bg-white px-3 py-1.5 text-xs font-medium text-[#0A1128] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                    />
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="rounded-lg bg-[#1E40AF] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1E3A8A] disabled:opacity-60"
                    >
                      {savingNote ? "Saving..." : "Save"}
                    </button>
                  </form>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#334155]">
                    Status History
                  </h3>
                  <ul className="mt-2 space-y-2 text-xs text-[#0A1128]">
                    {selected.statusHistory.map((entry, idx) => (
                      <li
                        key={`${entry.changedAt}-${idx}`}
                        className="rounded-lg border border-slate-300 bg-[#F8FAFC] p-2.5"
                      >
                        <span className="font-bold text-[#1E40AF]">{entry.status}</span> —{" "}
                        <span className="font-semibold">{entry.changedBy}</span>{" "}
                        <span className="text-[#334155]">
                          ({new Date(entry.changedAt).toLocaleString()})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-[#334155]">
                Select a request row from the table to inspect full details, copy its reference ID,
                view status history, and append internal notes.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}