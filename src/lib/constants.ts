import type { Folder, UserProfile } from "@/lib/types";

export const STORAGE_KEY = "future-apm-star.v1";
export const MAX_LINKED_STORIES = 5;
export const ALL_STORIES = "all";

export const EMPTY_PROFILE: UserProfile = {
  resumeText: "",
  resumeFileName: null,
  jobDescription: "",
  updatedAt: null,
};

export function defaultFolders(now = "2026-01-01T00:00:00.000Z"): Folder[] {
  return [
    { id: "folder-leadership", name: "Leadership", createdAt: now },
    {
      id: "folder-conflict",
      name: "Cross-functional Conflict",
      createdAt: now,
    },
    { id: "folder-product", name: "Product Sense", createdAt: now },
    {
      id: "folder-resolution",
      name: "Conflict Resolution",
      createdAt: now,
    },
    { id: "folder-metrics", name: "Metrics & Technical", createdAt: now },
  ];
}

export function emptyState(): import("@/lib/types").AppState {
  return {
    profile: { ...EMPTY_PROFILE },
    folders: defaultFolders(),
    stories: [],
    applications: [],
  };
}
