import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "@fontsource-variable/manrope";
import "./landing.css";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <main className="nl">{children}</main>;
}
