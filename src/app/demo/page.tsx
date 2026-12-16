"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { CopyButton } from "@/components/ui/copy-button";
import { cloneDemoRequests, type DemoRequest } from "@/lib/demo/sample-requests";
import {
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
} from "@/lib/validation/request.schema";
import type { RequestPriority, RequestStatus } from "@/types/request";

const PAGE_SIZE = 10;
const DEMO_ACTOR = "demo-reviewer@flowdesk.dev";

const controlClass =
  "rounded-lg border-2 border-[#475569] bg-white px-3 py-2 text-sm font-medium text-[#0A1128] [color-scheme:light] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30";

const inlineSelectClass =
  "rounded-md border-2 border-[#475569] bg-white px-2 py-1 text-xs font-bold text-[#0A1128] [color-scheme:light] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30";

export default function DemoDashboardPage() {
  const [records, setRecords] = useState<DemoRequest[]>(() => cloneDemoRequests());
  const [selectedId, setSelectedId] = useState<string | null>("FD-20261215-3C9D4A");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [page, setPage] = useState(1);
  const [noteInput, setNoteInput] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const summary = useMemo(() => {
    const counts = {
      total: records.length,
      newCount: 0,
      inReviewCount: 0,
      inProgressCount: 0,
      resolvedCount: 0,
      closedCount: 0,
      byPriority: { low: 0, normal: 0, high: 0, urgent: 0 },
    };

    for (const item of records) {
      if (item.status === "NEW") counts.newCount += 1;
      if (item.status === "IN_REVIEW") counts.inReviewCount += 1;
      if (item.status === "IN_PROGRESS") counts.inProgressCount += 1;
      if (item.status === "RESOLVED") counts.resolvedCount += 1;
      if (item.status === "CLOSED") counts.closedCount += 1;

      if (item.priority === "LOW") counts.byPriority.low += 1;
      if (item.priority === "NORMAL") counts.byPriority.normal += 1;
      if (item.priority === "HIGH") counts.byPriority.high += 1;
      if (item.priority === "URGENT") counts.byPriority.urgent += 1;
    }

    return counts;
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((item) => {
      const matchesStatus = !statusFilter || item.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;

      return (
        item.requestId.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.serviceCategory.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredRecords.slice(start, start + PAGE_SIZE);
  }, [filteredRecords, safePage]);

  const selected = useMemo(
    () => records.find((item) => item.requestId === selectedId) ?? null,
    [records, selectedId]
  );

  function showTransientNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 2500);
  }

  function handleStatusChange(requestId: string, status: RequestStatus) {
    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((item) => {
        if (item.requestId !== requestId || item.status === status) return item;
        return {
          ...item,
          status,
          updatedAt: now,
          statusHistory: [
            ...item.statusHistory,
            {
              status,
              changedAt: now,
              changedBy: DEMO_ACTOR,
              note: "Updated locally in Interactive Demo Mode.",
            },
          ],
        };
      })
    );
    showTransientNotice(`Updated ${requestId} status to ${status} (local demo state).`);
  }

  function handlePriorityChange(requestId: string, priority: RequestPriority) {
    const now = new Date().toISOString();
    setRecords((prev) =>
      prev.map((item) =>
        item.requestId === requestId ? { ...item, priority, updatedAt: now } : item
      )
    );
    showTransientNotice(`Updated ${requestId} priority to ${priority} (local demo state).`);
  }

  function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!selected || !trimmed) return;

    const now = new Date().toISOString();
    const formattedLine = `[${now} | ${DEMO_ACTOR}] ${trimmed}`;

    setRecords((prev) =>
      prev.map((item) => {
        if (item.requestId !== selected.requestId) return item;
        return {
          ...item,
          updatedAt: now,
          internalNotes: item.internalNotes
            ? `${item.internalNotes}\n${formattedLine}`
            : formattedLine,
        };
      })
    );
    setNoteInput("");
    showTransientNotice(`Appended internal note to ${selected.requestId}.`);
  }

  function handleResetDemo() {
    setRecords(cloneDemoRequests());
    setSelectedId("FD-20261215-3C9D4A");
    setSearch("");
    setStatusFilter("");
    setPage(1);
    setNoteInput("");
    showTransientNotice("Demo dataset restored to initial 12 sample records.");
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0A1128]">
      <Navbar active="demo" />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        <div
          role="region"
          aria-label="Interactive demo notice"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#1E40AF] bg-blue-50 px-5 py-4"
        >
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1E40AF]">
              Interactive Demo Mode — No Login Required
            </p>
            <p className="mt-1 text-sm font-medium text-[#0A1128]">
              Explore search, status filters, pagination, status history, and live updates using 12
              local sample records. Changes remain in your browser and never touch production
              Airtable data or API quotas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetDemo}
              className="rounded-lg border-2 border-[#0A1128] bg-white px-4 py-2 text-xs font-bold text-[#0A1128] transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            >
              Reset Demo Data
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg bg-[#1E40AF] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
            >
              Production Admin Login
            </Link>
          </div>
        </div>

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0A1128]">
              FlowDesk Operations (Demo)
            </h1>
            <p className="text-sm text-[#334155]">
              Test filtering, inline status/priority updates, and timestamped internal notes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <label htmlFor="demo-search" className="sr-only">
              Search sample requests
            </label>
            <input
              id="demo-search"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search ID, name, company..."
              className={controlClass}
            />
            <label htmlFor="demo-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="demo-status-filter"
              value={statusFilter}
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className={controlClass}
            >
              <option value="" className="bg-white text-[#0A1128]">
                All Statuses
              </option>
              {REQUEST_STATUSES.map((s) => (
                <option key={s} value={s} className="bg-white text-[#0A1128]">
                  {s}
                </option>
              ))}
            </select>
          </div>
        </header>

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-lg border-2 border-[#064E3B] bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-[#064E3B]"
          >
            {notice}
          </div>
        )}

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
                {pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center font-semibold text-[#334155]">
                      No sample requests match the current filter.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((item) => {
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
                              handlePriorityChange(
                                item.requestId,
                                e.target.value as RequestPriority
                              )
                            }
                            className={inlineSelectClass}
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
                              handleStatusChange(
                                item.requestId,
                                e.target.value as RequestStatus
                              )
                            }
                            className={inlineSelectClass}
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

            <div className="flex items-center justify-between border-t-2 border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-[#0A1128]">
              <span>
                Page {safePage} of {totalPages} ({filteredRecords.length} matching)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-md border-2 border-[#0A1128] bg-white px-3 py-1 font-bold text-[#0A1128] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-md border-2 border-[#0A1128] bg-white px-3 py-1 font-bold text-[#0A1128] hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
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
                    <p className="mt-1 text-xs font-semibold text-[#334155]">
                      Category: {selected.serviceCategory}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton value={selected.requestId} label="Copy ID" compact />
                    <Link
                      href={`/track?ref=${encodeURIComponent(selected.requestId)}`}
                      className="inline-flex items-center rounded-md border border-[#0A1128] bg-white px-2.5 py-1 text-xs font-semibold text-[#0A1128] transition hover:bg-slate-100"
                    >
                      Live Track
                    </Link>
                  </div>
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
                    <label htmlFor="demo-internal-note-input" className="sr-only">
                      Add internal note
                    </label>
                    <input
                      id="demo-internal-note-input"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Try adding an internal note..."
                      className="flex-1 rounded-lg border-2 border-[#475569] bg-white px-3 py-1.5 text-xs font-medium text-[#0A1128] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1E40AF] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1E3A8A]"
                    >
                      Save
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
                        {entry.note && (
                          <p className="mt-1 text-xs text-[#334155]">{entry.note}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-sm font-medium text-[#334155]">
                Select any request row to inspect its description, copy its reference ID, view
                status history, and test adding internal notes.
              </p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}