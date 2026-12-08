"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useApp } from "@/lib/store";

export function FolderPickerDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  initialIds,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  initialIds: string[];
  onConfirm: (folderIds: string[]) => void;
}) {
  const { folders, createFolder } = useApp();
  const [selected, setSelected] = useState<string[]>(initialIds);
  const [folderName, setFolderName] = useState("");
  const [error, setError] = useState("");
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open && !wasOpen.current) {
      setSelected(initialIds);
      setFolderName("");
      setError("");
    }
    wasOpen.current = open;
  }, [open, initialIds]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  function addFolder() {
    const result = createFolder(folderName);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (result.folder) {
      setSelected((current) => [...current, result.folder!.id]);
      setFolderName("");
      setError("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {folders.length === 0 && (
            <p className="text-sm text-muted-foreground">Create a folder to store this story.</p>
          )}
          {folders.map((folder) => {
            const checked = selected.includes(folder.id);
            return (
              <label
                key={folder.id}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 has-checked:border-primary has-checked:bg-primary/5"
              >
                <input
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={checked}
                  onChange={() => toggle(folder.id)}
                />
                <span className="text-sm">{folder.name}</span>
              </label>
            );
          })}
        </div>
        <div className="flex gap-2">
          <Input
            value={folderName}
            onChange={(event) => setFolderName(event.target.value)}
            placeholder="New folder name"
            aria-label="New folder name"
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addFolder();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addFolder}>
            Add
          </Button>
        </div>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={selected.length === 0}
            onClick={() => {
              onConfirm(selected);
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
