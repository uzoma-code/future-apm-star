"use client";

import { useRef, useState } from "react";
import { FolderPickerDialog } from "@/components/folder-picker";
import { StoryCard } from "@/components/story-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/lib/store";
import type { DraftCard, StarAnswer } from "@/lib/types";

type LocalDraft = DraftCard & { folderIds: string[] };

function roleLabel(jobDescription: string) {
  const line = jobDescription
    .split("\n")
    .map((item) => item.trim())
    .find(Boolean);
  return (line ?? "Target role").slice(0, 90);
}

function matchFolderId(suggested: string, folders: { id: string; name: string }[]) {
  const needle = suggested.trim().toLowerCase();
  return (
    folders.find((folder) => folder.name.toLowerCase() === needle)?.id ??
    folders.find((folder) => {
      const name = folder.name.toLowerCase();
      return name.includes(needle) || needle.includes(name);
    })?.id ??
    null
  );
}

export function PrepView() {
  const { profile, folders, saveStory, updateStory, updateProfile } = useApp();
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [fileError, setFileError] = useState("");
  const [formError, setFormError] = useState("");
  const [generateError, setGenerateError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [drafts, setDrafts] = useState<LocalDraft[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pickerId, setPickerId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const resumeText = profile.resumeText;
  const jobDescription = profile.jobDescription;

  async function readFile(file: File) {
    setFileError("");
    setParsing(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/parse-resume", { method: "POST", body });
      const payload = (await response.json()) as { text?: string; error?: string };
      if (!response.ok || !payload.text) {
        setFileError(payload.error || "That file could not be read.");
        return;
      }
      updateProfile({ resumeText: payload.text, resumeFileName: file.name });
    } catch {
      setFileError("That file could not be read. Paste your experience instead.");
    } finally {
      setParsing(false);
    }
  }

  function onFiles(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    void readFile(file);
  }

  async function generate() {
    const resume = resumeText.trim();
    const job = jobDescription.trim();
    if (!resume || !job) {
      setFormError(
        !resume && !job
          ? "Add your experience and a job description before generating."
          : !resume
            ? "Add your resume or experience before generating."
            : "Paste a target job description before generating.",
      );
      return;
    }
    setFormError("");
    setGenerateError("");
    setGenerating(true);
    setEditingId(null);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: resume, jobDescription: job }),
      });
      const raw = await response.text();
      let payload: { questions?: DraftCard[]; error?: string } = {};
      try {
        payload = JSON.parse(raw) as { questions?: DraftCard[]; error?: string };
      } catch {
        setGenerateError("Generation failed. Try again in a moment.");
        return;
      }
      if (!response.ok || !payload.questions) {
        setGenerateError(payload.error || "Generation failed. Try again.");
        return;
      }
      setDrafts(
        payload.questions.map((question) => ({
          ...question,
          id: crypto.randomUUID(),
          savedStoryId: null,
          folderIds: [],
        })),
      );
      setNotice("");
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setGenerateError("Generation failed. Check your connection and try again.");
    } finally {
      setGenerating(false);
    }
  }

  function updateDraftStar(id: string, star: StarAnswer) {
    setDrafts((current) => current.map((draft) => (draft.id === id ? { ...draft, star } : draft)));
  }

  function saveEdits(draft: LocalDraft) {
    if (draft.savedStoryId) {
      updateStory(draft.savedStoryId, { star: draft.star });
      setNotice("Saved your edits to the story library.");
    }
    setEditingId(null);
  }

  const pickerDraft = drafts.find((draft) => draft.id === pickerId) ?? null;
  const canGenerate = resumeText.trim().length > 0 && jobDescription.trim().length > 0;

  return (
    <div className="grid gap-8">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Your experience</CardTitle>
            <CardDescription>
              Upload a PDF or TXT resume, or paste internships, class projects, and leadership
              roles. This profile stays in this browser.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                onFiles(event.dataTransfer.files);
              }}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed px-3 py-3 ${
                dragging ? "border-primary bg-primary/5" : "border-border"
              }`}
            >
              <div className="text-sm">
                <p className="font-medium">{parsing ? "Reading file…" : "Drop a PDF or TXT resume"}</p>
                <p className="text-muted-foreground">
                  {profile.resumeFileName
                    ? `Loaded ${profile.resumeFileName}`
                    : "Or choose a file. You can still edit the text."}
                </p>
              </div>
              <Button type="button" variant="outline" onClick={() => fileRef.current?.click()} disabled={parsing}>
                Upload
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                className="sr-only"
                aria-label="Upload resume"
                onChange={(event) => {
                  onFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </div>
            {fileError && (
              <p className="text-sm text-destructive" role="alert">
                {fileError}
              </p>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="resume-text">Experience text</Label>
              <Textarea
                id="resume-text"
                data-testid="resume-text"
                value={resumeText}
                onChange={(event) => updateProfile({ resumeText: event.target.value })}
                placeholder="Paste what you worked on, who it was for, and what changed because of it."
                className="min-h-64"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-2xl">Target job description</CardTitle>
            <CardDescription>
              Paste the APM or rotational PM posting. Questions will follow its language and
              responsibilities.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="job-description">Job description</Label>
              <Textarea
                id="job-description"
                data-testid="job-description"
                value={jobDescription}
                onChange={(event) => updateProfile({ jobDescription: event.target.value })}
                placeholder="Paste the full posting, including what the team owns and how they describe the role."
                className="min-h-64 lg:min-h-[22rem]"
              />
            </div>
            <Button
              type="button"
              data-testid="generate-prep"
              className="h-11"
              disabled={!canGenerate || generating}
              onClick={() => void generate()}
            >
              {generating ? "Matching your experience to this role…" : "Generate tailored Q&As"}
            </Button>
            {!canGenerate && (
              <p className="text-sm text-muted-foreground">
                Both your experience and a job description are required.
              </p>
            )}
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            {generateError && (
              <p className="text-sm text-destructive" role="alert">
                {generateError}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div ref={resultsRef} className="grid gap-4">
        {drafts.length > 0 && (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-heading text-3xl">Tailored questions</h2>
              <p className="text-sm text-muted-foreground">
                {drafts.length} questions grounded in your experience. Edit any STAR answer, then
                save it into a folder.
              </p>
            </div>
            {notice && <p className="text-sm text-primary">{notice}</p>}
          </div>
        )}
        {drafts.map((draft) => (
          <StoryCard
            key={draft.id}
            question={draft.question}
            type={draft.type}
            star={draft.star}
            targetLabel={roleLabel(jobDescription)}
            editing={editingId === draft.id}
            onEdit={() => setEditingId(draft.id)}
            onCancelEdit={() => setEditingId(null)}
            onSaveEdits={() => saveEdits(draft)}
            onStarChange={(star) => updateDraftStar(draft.id, star)}
            actions={
              <>
                {draft.savedStoryId && <Badge variant="secondary">In your library</Badge>}
                <Button type="button" onClick={() => setPickerId(draft.id)}>
                  {draft.savedStoryId ? "Update folders" : "Save to folder"}
                </Button>
              </>
            }
          />
        ))}
      </div>

      <FolderPickerDialog
        open={Boolean(pickerDraft)}
        onOpenChange={(open) => {
          if (!open) setPickerId(null);
        }}
        title="Save to folders"
        description="A story can live in more than one folder so you can reuse it across interviews."
        confirmLabel={pickerDraft?.savedStoryId ? "Update folders" : "Save story"}
        initialIds={
          pickerDraft && pickerDraft.folderIds.length > 0
            ? pickerDraft.folderIds
            : [matchFolderId(pickerDraft?.suggestedFolder ?? "", folders)].filter(
                (id): id is string => Boolean(id),
              )
        }
        onConfirm={(folderIds) => {
          if (!pickerDraft) return;
          const saved = saveStory({
            id: pickerDraft.savedStoryId ?? undefined,
            question: pickerDraft.question,
            type: pickerDraft.type,
            star: pickerDraft.star,
            folderIds,
            targetLabel: roleLabel(jobDescription),
          });
          setDrafts((current) =>
            current.map((draft) =>
              draft.id === pickerDraft.id
                ? { ...draft, savedStoryId: saved.id, folderIds }
                : draft,
            ),
          );
          setNotice(`Saved to ${folderIds.length} folder${folderIds.length === 1 ? "" : "s"}.`);
        }}
      />
    </div>
  );
}
