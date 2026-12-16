import Link from "next/link";

interface NavbarProps {
  active?: "home" | "request" | "track" | "demo" | "dashboard";
}

export function Navbar({ active }: NavbarProps) {
  const linkClass = (isActive: boolean) =>
    isActive
      ? "rounded-md bg-white/15 px-3 py-1.5 text-sm font-semibold text-white underline underline-offset-4"
      : "rounded-md px-3 py-1.5 text-sm font-medium text-[#E2E8F0] transition hover:bg-white/10 hover:text-white";

  return (
    <header className="border-b border-slate-800 bg-[#0A1128] text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-white focus:outline-none focus:ring-2 focus:ring-[#93C5FD]"
        >
          Flow<span className="text-[#93C5FD]">Desk</span>
        </Link>
        <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2">
          <Link href="/request" className={linkClass(active === "request")}>
            Submit Request
          </Link>
          <Link href="/track" className={linkClass(active === "track")}>
            Track Status
          </Link>
          <Link href="/demo" className={linkClass(active === "demo")}>
            Live Demo
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-[#93C5FD] bg-[#1E40AF] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-[#93C5FD]"
          >
            Admin Portal
          </Link>
        </nav>
      </div>
    </header>
  );
}