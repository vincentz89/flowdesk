"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { CopyButton } from "@/components/ui/copy-button";
import { executeGraphQL } from "@/lib/graphql/client";
import type { PublicRequestView, RequestStatus } from "@/types/request";

const TRACK_REQUEST_QUERY = `
  query TrackRequest($requestId: String!) {
    requestByPublicId(requestId: $requestId) {
      requestId
      status
      serviceCategory
      createdAt
      updatedAt
    }
  }
`;

const STATUS_BADGE_STYLES: Record<RequestStatus, string> = {
  NEW: "border-[#1E3A8A] bg-blue-100 text-[#1E3A8A]",
  IN_REVIEW: "border-[#78350F] bg-amber-100 text-[#78350F]",
  IN_PROGRESS: "border-[#312E81] bg-indigo-100 text-[#312E81]",
  RESOLVED: "border-[#064E3B] bg-emerald-100 text-[#064E3B]",
  CLOSED: "border-[#0F172A] bg-slate-200 text-[#0F172A]",
};

function TrackRequestContent() {
  const searchParams = useSearchParams();
  const initialRef = (searchParams.get("ref") ?? "").trim().toUpperCase();

  const [reference, setReference] = useState(initialRef);
  const [result, setResult] = useState<PublicRequestView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const performLookup = useCallback(async (idToLookup: string) => {
    const normalized = idToLookup.trim().toUpperCase();
    if (!normalized) return;

    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const data = await executeGraphQL<{
        requestByPublicId: PublicRequestView | null;
      }>(TRACK_REQUEST_QUERY, { requestId: normalized });

      if (!data.requestByPublicId) {
        setError("No service request found for that reference ID.");
      } else {
        setResult(data.requestByPublicId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lookup failed.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRef) {
      setReference(initialRef);
      void performLookup(initialRef);
    }
  }, [initialRef, performLookup]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await performLookup(reference);
  }

  return (
    <div className="mx-auto max-w-xl rounded-2xl border-2 border-slate-300 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-[#0A1128]">Track Request Status</h1>
      <p className="mt-1.5 text-sm text-[#334155]">
        Enter your FlowDesk reference ID to view the current processing stage.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="track-ref" className="sr-only">
          Request Reference ID
        </label>
        <input
          id="track-ref"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="FD-20261215-A1B2C3"
          className="flex-1 rounded-lg border-2 border-[#475569] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold uppercase text-[#0A1128] placeholder:text-[#334155] focus:border-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/30"
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-[#1E40AF] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Checking..." : "Track"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border-2 border-[#991B1B] bg-red-50 p-3.5 text-sm font-semibold text-[#7F1D1D]"
        >
          {error}
        </p>
      )}

      {result && (
        <div className="mt-6 rounded-xl border-2 border-[#0A1128] bg-[#F8FAFC] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-4">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#334155]">
                Reference
              </span>
              <p className="mt-0.5 font-mono text-lg font-bold text-[#0A1128]">
                {result.requestId}
              </p>
            </div>
            <CopyButton value={result.requestId} label="Copy ID" compact />
          </div>

          <dl className="mt-3 divide-y divide-slate-300 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-semibold text-[#334155]">Status</dt>
              <dd>
                <span
                  className={`inline-block rounded-full border px-3 py-0.5 text-xs font-bold ${
                    STATUS_BADGE_STYLES[result.status]
                  }`}
                >
                  {result.status}
                </span>
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-semibold text-[#334155]">Service Category</dt>
              <dd className="font-semibold text-[#0A1128]">{result.serviceCategory}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-semibold text-[#334155]">Submitted</dt>
              <dd className="font-medium text-[#0A1128]">
                {new Date(result.createdAt).toLocaleString()}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-semibold text-[#334155]">Last Updated</dt>
              <dd className="font-medium text-[#0A1128]">
                {new Date(result.updatedAt).toLocaleString()}
              </dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

export default function TrackRequestPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0A1128]">
      <Navbar active="track" />
      <main className="px-6 py-14">
        <Suspense
          fallback={
            <div className="mx-auto max-w-xl rounded-2xl border-2 border-slate-300 bg-white p-8 text-sm font-semibold text-[#0A1128]">
              Loading request tracker...
            </div>
          }
        >
          <TrackRequestContent />
        </Suspense>
      </main>
    </div>
  );
}