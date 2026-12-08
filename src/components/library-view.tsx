"use client";

import { useMemo, useState } from "react";
import { FolderPickerDialog } from "@/components/folder-picker";
import { StoryCard } from "@/components/story-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ALL_STORIES } from "@/lib/constants";
import { downloadMarkdown, slugify, toMarkdown, type ExportDoc } from "@/lib/export-doc";
import { useApp } from "@/lib/store";
import { QUESTION_TYPES, type QuestionType, type StarAnswer } from "@/lib/types";

export function LibraryView({ onPrint }: { onPrint: (doc: ExportDoc) => void }) {
  const { folders, stories, createFolder, renameFolder, deleteFolder, updateStory, deleteStory } =
    useApp();
  const [folderId, setFolderId] = useState(ALL_STORIES);
  const [typeFilter, setTypeFilter] = useState<"all" | QuestionType>("all");
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStar, setDraftStar] = useState<StarAnswer | null>(null);
  const [pickerId, setPickerId] = useState<string | null>(null);
  const [newFolder, setNewFolder] = useState("");
  const [folderError, setFolderError] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteFolderId, setDeleteFolderId] = useState<string | null>(null);
  const [deleteStoryId, setDeleteStoryId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const activeFolderId =
    folderId !== ALL_STORIES && folders.some((folder) => folder.id === folderId)
      ? folderId
      : ALL_STORIES;

  const visible = useMemo(() => {
    return stories.filter((story) => {
      const inFolder = activeFolderId === ALL_STORIES || story.folderIds.includes(activeFolderId);
      const matchesType = typeFilter === "all" || story.type === typeFilter;
      return inFolder && matchesType;
    });
  }, [stories, activeFolderId, typeFilter]);

  const activeFolder = folders.find((folder) => folder.id === activeFolderId);

  function chooseFolder(id: string) {
    setFolderId(id);
    setRevealed([]);
    setEditingId(null);
    setDraftStar(null);
  }

  function togglePractice() {
    setPractice((current) => !current);
    setRevealed([]);
    setEditingId(null);
    setDraftStar(null);
  }
  const pickerStory = stories.find((story) => story.id === pickerId) ?? null;

  function folderNames(ids: string[]) {
    return folders.filter((folder) => ids.includes(folder.id)).map((folder) => folder.name);
  }

  function exportDoc(): ExportDoc {
    const title = activeFolder ? activeFolder.name : "All stories";
    return {
      title,
      subtitle:
        typeFilter === "all" ? "Future APM Star story library" : `${typeFilter} questions`,
      stories: visible.map((story) => ({
        question: story.question,
        type: story.type,
        folders: folderNames(story.folderIds),
        star: story.star,
      })),
    };
  }

  function addFolder() {
    const result = createFolder(newFolder);
    if (result.error) {
      setFolderError(result.error);
      return;
    }
    setNewFolder("");
    setFolderError("");
    if (result.folder) chooseFolder(result.folder.id);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Folders</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          <FolderButton
            active={activeFolderId === ALL_STORIES}
            label="All stories"
            count={stories.length}
            onClick={() => chooseFolder(ALL_STORIES)}
          />
          {folders.map((folder) => {
            const count = stories.filter((story) => story.folderIds.includes(folder.id)).length;
            const renaming = renamingId === folder.id;
            return (
              <div key={folder.id} className="grid gap-1">
                {renaming ? (
                  <form
                    className="flex gap-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const result = renameFolder(folder.id, renameValue);
                      if (result.error) {
                        setFolderError(result.error);
                        return;
                      }
                      setRenamingId(null);
                      setFolderError("");
                    }}
                  >
                    <Input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      aria-label={`Rename ${folder.name}`}
                    />
                    <Button type="submit" size="sm">
                      Save
                    </Button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1">
                    <FolderButton
                      active={activeFolderId === folder.id}
                      label={folder.name}
                      count={count}
                      onClick={() => chooseFolder(folder.id)}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Rename ${folder.name}`}
                      onClick={() => {
                        setRenamingId(folder.id);
                        setRenameValue(folder.name);
                      }}
                    >
                      Rename
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
          <form
            className="mt-2 grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addFolder();
            }}
          >
            <Input
              value={newFolder}
              onChange={(event) => setNewFolder(event.target.value)}
              placeholder="New folder"
              aria-label="New folder"
            />
            <Button type="submit" variant="outline">
              Create folder
            </Button>
          </form>
          {folderError && (
            <p className="text-sm text-destructive" role="alert">
              {folderError}
            </p>
          )}
          {activeFolder && (
            <Button
              type="button"
              variant="ghost"
              className="justify-start text-destructive"
              onClick={() => setDeleteFolderId(activeFolder.id)}
            >
              Delete this folder
            </Button>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-3xl">{activeFolder ? activeFolder.name : "All stories"}</h2>
            <p className="text-sm text-muted-foreground">
              {visible.length} saved {visible.length === 1 ? "story" : "stories"}
              {notice ? ` · ${notice}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={practice ? "default" : "outline"}
              aria-pressed={practice}
              data-testid="practice-mode"
              onClick={togglePractice}
            >
              {practice ? "Practice mode on" : "Practice mode"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => downloadMarkdown(`${slugify(activeFolder?.name ?? "all-stories")}.md`, toMarkdown(exportDoc()))}
            >
              Markdown
            </Button>
            <Button type="button" variant="outline" onClick={() => onPrint(exportDoc())}>
              Printable view
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Question type">
          <TypeChip active={typeFilter === "all"} label="All types" onClick={() => setTypeFilter("all")} />
          {QUESTION_TYPES.map((type) => (
            <TypeChip
              key={type}
              active={typeFilter === type}
              label={type}
              onClick={() => setTypeFilter(type)}
            />
          ))}
        </div>

        {practice && (
          <p className="rounded-xl bg-accent/70 px-4 py-3 text-sm text-accent-foreground">
            Answers are hidden. Rehearse the question, then reveal the STAR notes to check yourself.
          </p>
        )}

        {visible.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-sm text-muted-foreground">
              {stories.length === 0
                ? "Generated answers show up here after you save them to a folder from Prep."
                : "Nothing in this folder matches the filter. Try another folder or question type."}
            </CardContent>
          </Card>
        ) : (
          visible.map((story) => (
            <StoryCard
              key={story.id}
              question={story.question}
              type={story.type}
              star={editingId === story.id && draftStar ? draftStar : story.star}
              folderNames={folderNames(story.folderIds)}
              targetLabel={story.targetLabel}
              editing={editingId === story.id}
              practice={practice}
              revealed={revealed.includes(story.id)}
              onReveal={() => setRevealed((current) => [...current, story.id])}
              onHide={() => setRevealed((current) => current.filter((id) => id !== story.id))}
              onEdit={() => {
                setEditingId(story.id);
                setDraftStar(story.star);
              }}
              onCancelEdit={() => {
                setEditingId(null);
                setDraftStar(null);
              }}
              onSaveEdits={() => {
                if (!draftStar) return;
                updateStory(story.id, { star: draftStar });
                setEditingId(null);
                setDraftStar(null);
                setNotice("Edits saved.");
              }}
              onStarChange={setDraftStar}
              actions={
                practice ? undefined : (
                  <>
                    <Button type="button" onClick={() => setPickerId(story.id)}>
                      Folders
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setDeleteStoryId(story.id)}>
                      Remove
                    </Button>
                  </>
                )
              }
            />
          ))
        )}
      </div>

      <FolderPickerDialog
        open={Boolean(pickerStory)}
        onOpenChange={(open) => {
          if (!open) setPickerId(null);
        }}
        title="Assign folders"
        description="Choose every question style this story should appear under."
        confirmLabel="Save folders"
        initialIds={pickerStory?.folderIds ?? []}
        onConfirm={(folderIds) => {
          if (!pickerStory) return;
          updateStory(pickerStory.id, { folderIds });
          setNotice("Folders updated.");
        }}
      />

      <Dialog open={Boolean(deleteFolderId)} onOpenChange={(open) => !open && setDeleteFolderId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this folder?</DialogTitle>
            <DialogDescription>
              Stories stay in your library. They are only removed from this folder.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteFolderId(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (deleteFolderId) deleteFolder(deleteFolderId);
                setDeleteFolderId(null);
                chooseFolder(ALL_STORIES);
              }}
            >
              Delete folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteStoryId)} onOpenChange={(open) => !open && setDeleteStoryId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this story?</DialogTitle>
            <DialogDescription>
              It will also disappear from any company cheat sheets that link to it.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteStoryId(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (deleteStoryId) deleteStory(deleteStoryId);
                setDeleteStoryId(null);
              }}
            >
              Remove story
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}

function FolderButton({
  active,
  label,
  count,
  onClick,
}: {
  active: boolean;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm ${
        active ? "bg-primary text-primary-foreground" : "hover:bg-muted"
      }`}
    >
      <span className="truncate">{label}</span>
      <span className={active ? "text-primary-foreground/80" : "text-muted-foreground"}>{count}</span>
    </button>
  );
}

function TypeChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full px-3 py-1 text-sm ${
        active ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
      }`}
    >
      {label}
    </button>
  );
}
