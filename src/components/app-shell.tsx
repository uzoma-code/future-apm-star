"use client";

import { useState, useSyncExternalStore } from "react";
import { LibraryView } from "@/components/library-view";
import { PrepView } from "@/components/prep-view";
import { PrintableDialog } from "@/components/export-view";
import { TrackerView } from "@/components/tracker-view";
import { AppProvider, useApp } from "@/lib/store";
import type { ExportDoc } from "@/lib/export-doc";

type View = "prep" | "library" | "tracker";

const NAV: { id: View; label: string }[] = [
  { id: "prep", label: "Prep" },
  { id: "library", label: "Stories" },
  { id: "tracker", label: "Tracker" },
];

const VIEW_KEY = "future-apm-star.view";
let cachedViewRaw: string | undefined;
let cachedView: View = "prep";
const viewListeners = new Set<() => void>();

function subscribeView(listener: () => void) {
  viewListeners.add(listener);
  return () => viewListeners.delete(listener);
}

function getViewSnapshot() {
  const raw = sessionStorage.getItem(VIEW_KEY) ?? "";
  if (raw === cachedViewRaw) return cachedView;
  cachedViewRaw = raw;
  cachedView = raw === "library" || raw === "tracker" || raw === "prep" ? raw : "prep";
  return cachedView;
}

function selectView(next: View) {
  sessionStorage.setItem(VIEW_KEY, next);
  cachedViewRaw = next;
  cachedView = next;
  viewListeners.forEach((listener) => listener());
}

export function AppShell() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

function Shell() {
  const { ready } = useApp();
  const view = useSyncExternalStore(subscribeView, getViewSnapshot, () => "prep" as View);
  const [printDoc, setPrintDoc] = useState<ExportDoc | null>(null);

  return (
    <>
      <div className="no-print mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6">
        <header className="mb-8 flex flex-col gap-5 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-1 grid size-10 place-items-center rounded-full bg-primary text-primary-foreground">
              <StarMark />
            </span>
            <div>
              <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
                Interview prep
              </p>
              <h1 className="font-heading text-4xl leading-none text-foreground">Future APM Star</h1>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Turn a resume and a target APM role into STAR stories you can reuse, then keep
                every application in one place.
              </p>
            </div>
          </div>
          <nav className="flex rounded-full bg-card p-1 ring-1 ring-foreground/10" aria-label="Primary">
            {NAV.map((item) => (
              <button
                key={item.id}
                type="button"
                data-testid={`nav-${item.id}`}
                aria-current={view === item.id ? "page" : undefined}
                onClick={() => selectView(item.id)}
                className={`rounded-full px-4 py-2 text-sm ${
                  view === item.id ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </header>

        {ready ? (
          <main className="flex-1">
            {view === "prep" && <PrepView />}
            {view === "library" && <LibraryView onPrint={setPrintDoc} />}
            {view === "tracker" && <TrackerView onPrint={setPrintDoc} />}
          </main>
        ) : (
          <p className="text-sm text-muted-foreground">Loading your prep…</p>
        )}

        <footer className="mt-10 text-xs text-muted-foreground">
          Your resume, story folders, and applications are saved in this browser.
        </footer>
      </div>
      <PrintableDialog doc={printDoc} onOpenChange={(open) => !open && setPrintDoc(null)} />
    </>
  );
}

function StarMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 1.2 10.7 6.4l5.5.2-4.3 3.5 1.4 5.3L9 12.4 4.7 15.4 6.1 10 1.8 6.6l5.5-.2L9 1.2Z"
      />
    </svg>
  );
}
