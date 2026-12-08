"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { MAX_LINKED_STORIES } from "@/lib/constants";
import { downloadMarkdown, slugify, toMarkdown, type ExportDoc } from "@/lib/export-doc";
import { useApp } from "@/lib/store";
import { STAGES, type Stage } from "@/lib/types";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function isStage(value: string): value is Stage {
  return (STAGES as readonly string[]).includes(value);
}

export function TrackerView({ onPrint }: { onPrint: (doc: ExportDoc) => void }) {
  const { applications, stories, folders, addApplication, updateApplication, deleteApplication } =
    useApp();
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [dateApplied, setDateApplied] = useState(today);
  const [formError, setFormError] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [storyQuery, setStoryQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const sorted = useMemo(() => {
    return [...applications].sort((a, b) => {
      const byDate = b.dateApplied.localeCompare(a.dateApplied);
      return byDate || b.createdAt.localeCompare(a.createdAt);
    });
  }, [applications]);

  const active = applications.find((application) => application.id === activeId) ?? null;
  const counts = STAGES.map((stage) => ({
    stage,
    count: applications.filter((application) => application.stage === stage).length,
  }));

  function folderLabel(ids: string[]) {
    return folders.filter((folder) => ids.includes(folder.id)).map((folder) => folder.name);
  }

  function cheatSheet(applicationId: string): ExportDoc | null {
    const application = applications.find((item) => item.id === applicationId);
    if (!application) return null;
    const linked = application.linkedStoryIds
      .map((id) => stories.find((story) => story.id === id))
      .filter((story): story is NonNullable<typeof story> => Boolean(story));
    return {
      title: `${application.company} interview cheat sheet`,
      subtitle: application.roleTitle,
      meta: [
        `Stage: ${application.stage}`,
        application.dateApplied ? `Applied: ${application.dateApplied}` : "Applied: not set",
      ],
      notes: application.notes,
      stories: linked.map((story) => ({
        question: story.question,
        type: story.type,
        folders: folderLabel(story.folderIds),
        star: story.star,
      })),
    };
  }

  const filteredStories = stories.filter((story) => {
    const query = storyQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      story.question.toLowerCase().includes(query) ||
      folderLabel(story.folderIds).some((name) => name.toLowerCase().includes(query))
    );
  });

  function resetForm() {
    setCompany("");
    setRoleTitle("");
    setDateApplied(today());
    setFormError("");
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-3xl">Application tracker</h2>
          <p className="text-sm text-muted-foreground">
            Every APM program in one place, from the application through the final round.
          </p>
        </div>
        <Button
          type="button"
          data-testid="add-application"
          onClick={() => {
            resetForm();
            setOpen(true);
          }}
        >
          Add application
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {counts.map((item) => (
          <div key={item.stage} className="rounded-xl bg-card px-3 py-2 ring-1 ring-foreground/10">
            <p className="text-xs text-muted-foreground">{item.stage}</p>
            <p className="font-heading text-2xl">{item.count}</p>
          </div>
        ))}
      </div>

      {sorted.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-sm text-muted-foreground">
            No applications yet. Add a company, role, and the date you applied.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Applied</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Notes</th>
                <th className="px-4 py-3 font-medium">Stories</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((application) => (
                <tr key={application.id} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="font-medium underline-offset-4 hover:underline"
                      onClick={() => {
                        setStoryQuery("");
                        setConfirmDelete(false);
                        setActiveId(application.id);
                      }}
                    >
                      {application.company}
                    </button>
                  </td>
                  <td className="px-4 py-3">{application.roleTitle}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{application.dateApplied || "—"}</td>
                  <td className="px-4 py-3">
                    <Select
                      value={application.stage}
                      onValueChange={(value) => {
                        if (isStage(value)) updateApplication(application.id, { stage: value });
                      }}
                    >
                      <SelectTrigger aria-label={`Stage for ${application.company}`} className="w-44">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map((stage) => (
                          <SelectItem key={stage} value={stage}>
                            {stage}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="max-w-56 px-4 py-3">
                    <button
                      type="button"
                      className="line-clamp-2 text-left text-muted-foreground"
                      onClick={() => setActiveId(application.id)}
                    >
                      {application.notes.trim() || "Add notes"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="text-primary underline-offset-4 hover:underline"
                      onClick={() => setActiveId(application.id)}
                    >
                      {application.linkedStoryIds.length} linked
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">New application</DialogTitle>
            <DialogDescription>Track a program as soon as you submit.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!company.trim() || !roleTitle.trim()) {
                setFormError("Company and role title are required.");
                return;
              }
              const created = addApplication({
                company,
                roleTitle,
                dateApplied,
                stage: "Applied",
                notes: "",
              });
              setOpen(false);
              setActiveId(created.id);
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="company">Company</Label>
              <Input
                id="company"
                data-testid="company"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="role-title">Role title</Label>
              <Input
                id="role-title"
                data-testid="role-title"
                value={roleTitle}
                onChange={(event) => setRoleTitle(event.target.value)}
                placeholder="Associate Product Manager"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="date-applied">Date applied</Label>
              <Input
                id="date-applied"
                type="date"
                value={dateApplied}
                onChange={(event) => setDateApplied(event.target.value)}
              />
            </div>
            {formError && (
              <p className="text-sm text-destructive" role="alert">
                {formError}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Save application</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Sheet
        open={Boolean(active)}
        onOpenChange={(next) => {
          if (!next) {
            setActiveId(null);
            setConfirmDelete(false);
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto" style={{ maxWidth: "40rem" }}>
          {active && (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-2xl">{active.company}</SheetTitle>
                <SheetDescription>Interview cheat sheet and recruiting notes.</SheetDescription>
              </SheetHeader>
              <div className="grid gap-4 px-4 pb-8">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-company">Company</Label>
                    <Input
                      id="edit-company"
                      value={active.company}
                      onChange={(event) =>
                        updateApplication(active.id, { company: event.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-role">Role title</Label>
                    <Input
                      id="edit-role"
                      value={active.roleTitle}
                      onChange={(event) =>
                        updateApplication(active.id, { roleTitle: event.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="edit-date">Date applied</Label>
                    <Input
                      id="edit-date"
                      type="date"
                      value={active.dateApplied}
                      onChange={(event) =>
                        updateApplication(active.id, { dateApplied: event.target.value })
                      }
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Stage</Label>
                    <Select
                      value={active.stage}
                      onValueChange={(value) => {
                        if (isStage(value)) updateApplication(active.id, { stage: value });
                      }}
                    >
                      <SelectTrigger className="w-full" aria-label="Application stage">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STAGES.map((stage) => (
                          <SelectItem key={stage} value={stage}>
                            {stage}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="job-notes">Notes</Label>
                  <Textarea
                    id="job-notes"
                    data-testid="job-notes"
                    value={active.notes}
                    onChange={(event) => updateApplication(active.id, { notes: event.target.value })}
                    placeholder="Interviewers, prompts they hinted at, thank-you notes, timing."
                    className="min-h-28"
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-heading text-lg">Linked stories</h3>
                    <p className="text-xs text-muted-foreground">
                      {active.linkedStoryIds.length} / {MAX_LINKED_STORIES}
                    </p>
                  </div>
                  <Input
                    value={storyQuery}
                    onChange={(event) => setStoryQuery(event.target.value)}
                    placeholder="Search saved questions"
                    aria-label="Search saved questions"
                  />
                  {stories.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Save Q&A cards from Prep into a folder, then link up to five of them here.
                    </p>
                  ) : (
                    <div className="grid max-h-72 gap-2 overflow-y-auto">
                      {filteredStories.map((story) => {
                        const checked = active.linkedStoryIds.includes(story.id);
                        const atCap = active.linkedStoryIds.length >= MAX_LINKED_STORIES;
                        return (
                          <label
                            key={story.id}
                            className="flex items-start gap-3 rounded-lg border border-border px-3 py-2 has-checked:border-primary has-checked:bg-primary/5"
                          >
                            <input
                              type="checkbox"
                              className="mt-1 size-4 accent-[var(--primary)]"
                              checked={checked}
                              disabled={!checked && atCap}
                              onChange={() => {
                                const linkedStoryIds = checked
                                  ? active.linkedStoryIds.filter((id) => id !== story.id)
                                  : [...active.linkedStoryIds, story.id].slice(0, MAX_LINKED_STORIES);
                                updateApplication(active.id, { linkedStoryIds });
                              }}
                            />
                            <span className="grid gap-0.5">
                              <span className="text-sm">{story.question}</span>
                              <span className="text-xs text-muted-foreground">
                                {[story.type, ...folderLabel(story.folderIds)].join(" · ")}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={active.linkedStoryIds.length === 0}
                    onClick={() => {
                      const doc = cheatSheet(active.id);
                      if (doc) {
                        downloadMarkdown(
                          `${slugify(active.company)}-cheat-sheet.md`,
                          toMarkdown(doc),
                        );
                      }
                    }}
                  >
                    Markdown
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={active.linkedStoryIds.length === 0}
                    onClick={() => {
                      const doc = cheatSheet(active.id);
                      if (doc) onPrint(doc);
                    }}
                  >
                    Printable view
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setConfirmDelete(true)}>
                    Delete application
                  </Button>
                </div>
                {confirmDelete && (
                  <div className="rounded-xl bg-destructive/10 p-3 text-sm">
                    <p>Delete {active.company}? Linked stories stay in your library.</p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => {
                          deleteApplication(active.id);
                          setActiveId(null);
                        }}
                      >
                        Delete
                      </Button>
                      <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
