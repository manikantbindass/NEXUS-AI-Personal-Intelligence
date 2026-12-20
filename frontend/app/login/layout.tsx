import Brand from "../brand";
import { ShieldCheck } from "lucide-react";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-white/10">
        <div className="wrap flex h-19 items-center justify-between">
          <Brand />
          <span className="flex items-center gap-2 text-sm muted">
            <ShieldCheck size={17} /> Local workspace
          </span>
        </div>
      </header>
      <main className="wrap">{children}</main>
    </>
  );
}
