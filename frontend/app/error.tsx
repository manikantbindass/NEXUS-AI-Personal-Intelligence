"use client";
export default function ErrorBoundary({ reset }: { reset: () => void }) {
  return (
    <main className="panel my-12 p-8" role="alert">
      <h1>Workspace interrupted</h1>
      <p>Check recent activity before repeating a change.</p>
      <button className="primary mt-4" onClick={reset}>
        Reload workspace
      </button>
    </main>
  );
}
