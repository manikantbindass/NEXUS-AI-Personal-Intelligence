import type { Metadata } from "next";
import {connection} from "next/server";

import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./center.css";
import "./center/chat.css";
import "./center/google.css";
import "./center/career/career.css";
import "./center/gate/gate.css";
import "./center/exams/exams.css";
import "./center/rbi/finance.css";
import "./center/knowledge/knowledge.css";
import "./center/developer/developer.css";
import "./center/workflows/workflows.css";
import "./center/system.css";
import "./center/exams/studio.css";

export const metadata: Metadata = {
  title: "NEXUS AI · Personal Intelligence",
  description: "Plan tasks, track study goals, manage opportunities and search local PDFs in a private workspace.",
};

export default async function Layout({ children }: { children: React.ReactNode }) {
  if(process.env.NEXT_PUBLIC_NEXUS_HOSTED==="1")await connection();
  return <html lang="en">
    <body>
      {children}
    </body>
  </html>;
}
