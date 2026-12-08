"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { STAR_FIELDS, type QuestionType, type StarAnswer } from "@/lib/types";

export function StoryCard({
  question,
  type,
  star,
  folderNames,
  targetLabel,
  editing,
  practice,
  revealed,
  onReveal,
  onHide,
  onEdit,
  onCancelEdit,
  onSaveEdits,
  onStarChange,
  actions,
}: {
  question: string;
  type: QuestionType;
  star: StarAnswer;
  folderNames?: string[];
  targetLabel?: string;
  editing?: boolean;
  practice?: boolean;
  revealed?: boolean;
  onReveal?: () => void;
  onHide?: () => void;
  onEdit?: () => void;
  onCancelEdit?: () => void;
  onSaveEdits?: () => void;
  onStarChange?: (star: StarAnswer) => void;
  actions?: ReactNode;
}) {
  const hidden = Boolean(practice && !revealed && !editing);

  return (
    <Card className="bg-card/95">
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={type === "Behavioral" ? "default" : "secondary"}>{type}</Badge>
          {folderNames?.map((name) => (
            <Badge key={name} variant="outline">
              {name}
            </Badge>
          ))}
        </div>
        <h3 className="font-heading text-xl leading-snug text-foreground">{question}</h3>
        {targetLabel && (
          <p className="text-xs text-muted-foreground">Tailored from: {targetLabel}</p>
        )}
      </CardHeader>
      <CardContent>
        {hidden ? (
          <button
            type="button"
            onClick={onReveal}
            className="flex min-h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/30 bg-primary/5 px-4 py-8 text-center transition-colors hover:bg-primary/10"
          >
            <span className="font-heading text-lg text-primary">Answer hidden</span>
            <span className="text-sm text-muted-foreground">
              Say it out loud, then reveal your STAR notes.
            </span>
          </button>
        ) : editing && onStarChange ? (
          <div className="grid gap-3">
            {STAR_FIELDS.map((field) => (
              <label key={field.key} className="grid gap-1.5">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {field.letter} · {field.label}
                </span>
                <Textarea
                  value={star[field.key]}
                  onChange={(event) =>
                    onStarChange({ ...star, [field.key]: event.target.value })
                  }
                  className="min-h-24"
                />
              </label>
            ))}
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {STAR_FIELDS.map((field) => (
              <div
                key={field.key}
                className={`rounded-xl bg-muted/70 p-3 ${
                  field.key === "action" || field.key === "result" ? "sm:col-span-2" : ""
                }`}
              >
                <div className="mb-1.5 flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  <span className="grid size-5 place-items-center rounded-full bg-accent font-heading text-[11px] text-accent-foreground">
                    {field.letter}
                  </span>
                  {field.label}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{star[field.key]}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {!hidden && (editing || onEdit || actions || (practice && revealed)) && (
        <CardFooter className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button type="button" onClick={onSaveEdits}>
                Save edits
              </Button>
              <Button type="button" variant="outline" onClick={onCancelEdit}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              {practice && revealed && (
                <Button type="button" variant="outline" onClick={onHide}>
                  Hide answer
                </Button>
              )}
              {onEdit && !practice && (
                <Button type="button" variant="outline" onClick={onEdit}>
                  Edit
                </Button>
              )}
              {actions}
            </>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
