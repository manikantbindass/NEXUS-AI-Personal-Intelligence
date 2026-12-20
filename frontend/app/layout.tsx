import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Research Library · NEXUS AI",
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
        <div className="hero relative overflow-hidden">
          <svg className="wave" viewBox="0 0 520 200" fill="none" aria-hidden="true">
            {Array.from({length: 38}, (_, i) => <path key={i}
              d={`M0 ${125-i} Q90 ${115+i*3} 185 ${70+i*2} T350 ${100-i} T540 ${110+i*2}`}
              stroke="currentColor" strokeWidth=".8" />)}
          </svg>
          <div className="relative">
            <p className="eyebrow">Research &amp; knowledge</p>
            <h1>Research Library</h1>
            <p className="muted">Search a PDF for keywords and trace each passage to its page.</p>
          </div>
        </div>
        {children}
        <footer className="my-7 text-sm muted">Your PDF stays on this computer. The app saves no documents or search history.</footer>
      </main>
    </body>
  </html>;
}
