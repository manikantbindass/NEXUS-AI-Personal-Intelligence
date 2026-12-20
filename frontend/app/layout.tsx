import type { Metadata } from "next";

import "./globals.css";
import "./center.css";
import "./center/chat.css";
import "./center/google.css";
import "./center/career/career.css";
import "./center/gate/gate.css";
import "./center/rbi/finance.css";
import "./center/knowledge/knowledge.css";
import "./center/developer/developer.css";
import "./center/workflows/workflows.css";

export const metadata: Metadata = {
  title: "NEXUS AI · Personal Intelligence",
  description: "Plan tasks, track study goals, manage opportunities and search local PDFs in a private workspace.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en">
    <body>
      {children}
    </body>
  </html>;
}
