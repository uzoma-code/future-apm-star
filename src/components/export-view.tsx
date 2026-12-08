"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { STAR_FIELDS } from "@/lib/types";
import type { ExportDoc } from "@/lib/export-doc";

export function ExportBody({ doc }: { doc: ExportDoc }) {
  return (
    <div className="grid gap-6">
      <header className="grid gap-1">
        <h2 className="font-heading text-3xl leading-tight">{doc.title}</h2>
        {doc.subtitle && <p className="text-sm text-muted-foreground">{doc.subtitle}</p>}
        {doc.meta && doc.meta.length > 0 && (
          <ul className="mt-2 text-sm text-muted-foreground">
            {doc.meta.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </header>
      {doc.notes?.trim() && (
        <section>
          <h3 className="font-heading text-lg">Notes</h3>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{doc.notes}</p>
        </section>
      )}
      {doc.stories.length === 0 ? (
        <p className="text-sm text-muted-foreground">No stories in this export yet.</p>
      ) : (
        doc.stories.map((story, index) => (
          <section key={`${story.question}-${index}`} className="break-inside-avoid">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              {[story.type, ...story.folders].filter(Boolean).join(" · ")}
            </p>
            <h3 className="mt-1 font-heading text-xl leading-snug">
              {index + 1}. {story.question}
            </h3>
            <div className="mt-3 grid gap-3">
              {STAR_FIELDS.map((field) => (
                <p key={field.key} className="text-sm leading-relaxed">
                  <span className="font-medium">
                    {field.letter} · {field.label}.{" "}
                  </span>
                  {story.star[field.key]}
                </p>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

export function PrintableDialog({
  doc,
  onOpenChange,
}: {
  doc: ExportDoc | null;
  onOpenChange: (open: boolean) => void;
}) {
  useEffect(() => {
    if (!doc) return;
    const onAfterPrint = () => onOpenChange(false);
    window.addEventListener("afterprint", onAfterPrint);
    return () => window.removeEventListener("afterprint", onAfterPrint);
  }, [doc, onOpenChange]);

  return (
    <>
      <Dialog open={Boolean(doc)} onOpenChange={onOpenChange}>
        <DialogContent className="no-print max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Printable view</DialogTitle>
            <DialogDescription>
              Review the sheet, then print it or save it as a PDF from the print dialog.
            </DialogDescription>
          </DialogHeader>
          {doc && <ExportBody doc={doc} />}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button type="button" onClick={() => window.print()}>
              Print
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {doc && (
        <article className="print-sheet bg-white px-10 py-8 text-black" aria-hidden="true">
          <ExportBody doc={doc} />
        </article>
      )}
    </>
  );
}
