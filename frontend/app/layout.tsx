import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "NEXUS AI · Personal Intelligence",
  description: "Find and verify passages in a PDF on your computer.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en">
    <body>
      <header className="border-b border-white/10">
        <div className="wrap flex h-19 items-center justify-between">
          <div className="flex items-center gap-3 text-xl font-semibold tracking-tight">
            <svg width="33" height="33" viewBox="0 0 34 34" fill="none" aria-hidden="true">
              <path d="M4 29V5L29 29V5M4 17l12 12M17 5l12 12" stroke="var(--lime)" strokeWidth="4" strokeLinejoin="round"/>
            </svg>
            NEXUS AI
          </div>
          <span className="flex items-center gap-2 text-sm text-[#c2ceb0]"><ShieldCheck size={17}/> Local workspace</span>
        </div>
      </header>
      <main className="wrap">
        {children}
      </main>
    </body>
  </html>;
}
