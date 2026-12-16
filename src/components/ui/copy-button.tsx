"use client";

import { useState } from "react";

interface CopyButtonProps {
  value: string;
  label?: string;
  compact?: boolean;
}

export function CopyButton({
  value,
  label = "Copy ID",
  compact = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      const temp = document.createElement("textarea");
      temp.value = value;
      temp.setAttribute("readonly", "");
      temp.style.position = "absolute";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      document.execCommand("copy");
      document.body.removeChild(temp);
      setCopied(true);
    }

    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void handleCopy();
      }}
      aria-label={`Copy ${value}`}
      className={
        compact
          ? "inline-flex items-center gap-1 rounded-md border border-[#1E40AF] bg-white px-2.5 py-1 text-xs font-semibold text-[#1E40AF] transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
          : "inline-flex items-center gap-2 rounded-lg border-2 border-[#1E40AF] bg-white px-3.5 py-2 text-sm font-semibold text-[#1E40AF] transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-[#1E40AF]"
      }
    >
      <span aria-live="polite">{copied ? "Copied!" : label}</span>
    </button>
  );
}