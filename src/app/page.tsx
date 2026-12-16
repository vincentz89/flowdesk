import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0A1128] text-white">
      <Navbar active="home" />

      <main>
        <section className="mx-auto max-w-5xl px-6 py-20 text-center sm:py-24">
          <p className="mb-4 text-xs font-bold uppercase tracking-widest text-[#93C5FD]">
            Service Request Management & Workflow Automation
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl">
            From customer requests to automated business operations.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#E2E8F0]">
            Capture incoming client requests through a validated GraphQL API, persist operational
            records in Airtable, and trigger downstream Gmail alerts via Zapier.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/request"
              className="rounded-lg border border-[#93C5FD] bg-[#1E40AF] px-6 py-3 text-base font-semibold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#93C5FD]"
            >
              Submit a Service Request
            </Link>
            <Link
              href="/track"
              className="rounded-lg border-2 border-[#E2E8F0] bg-white px-6 py-3 text-base font-semibold text-[#0A1128] transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#93C5FD]"
            >
              Track Existing Request
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border-2 border-[#93C5FD] bg-[#111C3A] px-6 py-3 text-base font-semibold text-white transition hover:bg-[#1B2B56] focus:outline-none focus:ring-2 focus:ring-[#93C5FD]"
            >
              Explore Demo Dashboard
            </Link>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-6 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Validated Intake",
              body: "Zod schemas, honeypot protection, and rate-limited submission.",
            },
            {
              step: "02",
              title: "GraphQL Layer",
              body: "Typed GraphQL Yoga resolvers with service and repository separation.",
            },
            {
              step: "03",
              title: "Airtable Core",
              body: "Retry-safe REST integration with read caching and JSON audit history.",
            },
            {
              step: "04",
              title: "Zapier + Gmail",
              body: "Free-tier New Requests view trigger feeding operations alerts.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-600 bg-[#111C3A] p-6"
            >
              <span className="text-xs font-bold tracking-wider text-[#93C5FD]">
                STEP {item.step}
              </span>
              <h2 className="mt-2 text-lg font-bold text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E2E8F0]">{item.body}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}