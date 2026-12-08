"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { emptyState, MAX_LINKED_STORIES, STORAGE_KEY } from "@/lib/constants";
import {
  QUESTION_TYPES,
  STAGES,
  type AppState,
  type Folder,
  type JobApplication,
  type QuestionType,
  type Stage,
  type StarAnswer,
  type Story,
  type UserProfile,
} from "@/lib/types";

type NewStory = Omit<Story, "id" | "createdAt" | "updatedAt"> & { id?: string };

type AppContextValue = {
  ready: boolean;
  profile: UserProfile;
  folders: Folder[];
  stories: Story[];
  applications: JobApplication[];
  updateProfile: (partial: Partial<UserProfile>) => void;
  createFolder: (name: string) => { folder?: Folder; error?: string };
  renameFolder: (id: string, name: string) => { error?: string };
  deleteFolder: (id: string) => void;
  saveStory: (input: NewStory) => Story;
  updateStory: (
    id: string,
    partial: Partial<Pick<Story, "star" | "question" | "folderIds" | "type">>,
  ) => void;
  deleteStory: (id: string) => void;
  addApplication: (
    input: Pick<JobApplication, "company" | "roleTitle" | "dateApplied" | "stage" | "notes">,
  ) => JobApplication;
  updateApplication: (
    id: string,
    partial: Partial<
      Pick<
        JobApplication,
        "company" | "roleTitle" | "dateApplied" | "stage" | "notes" | "linkedStoryIds"
      >
    >,
  ) => void;
  deleteApplication: (id: string) => void;
};

const SERVER_STATE: AppState = emptyState();
let cachedRaw: string | undefined;
let cachedState: AppState = SERVER_STATE;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function isQuestionType(value: string): value is QuestionType {
  return (QUESTION_TYPES as readonly string[]).includes(value);
}

function isStage(value: string): value is Stage {
  return (STAGES as readonly string[]).includes(value);
}

function asStar(value: unknown): StarAnswer {
  const star = isRecord(value) ? value : {};
  return {
    situation: asString(star.situation),
    task: asString(star.task),
    action: asString(star.action),
    result: asString(star.result),
  };
}

function normalize(raw: unknown): AppState {
  const base = emptyState();
  if (!isRecord(raw)) return base;

  const profileRaw = isRecord(raw.profile) ? raw.profile : {};
  const profile: UserProfile = {
    resumeText: asString(profileRaw.resumeText),
    resumeFileName:
      typeof profileRaw.resumeFileName === "string" ? profileRaw.resumeFileName : null,
    jobDescription: asString(profileRaw.jobDescription),
    updatedAt: typeof profileRaw.updatedAt === "string" ? profileRaw.updatedAt : null,
  };

  const folders: Folder[] = Array.isArray(raw.folders)
    ? raw.folders.flatMap((item) => {
        if (!isRecord(item) || typeof item.id !== "string") return [];
        const name = asString(item.name).trim();
        if (!name) return [];
        return [
          {
            id: item.id,
            name,
            createdAt: asString(item.createdAt, new Date().toISOString()),
          },
        ];
      })
    : [];

  const resolvedFolders = folders.length ? folders : base.folders;
  const folderIds = new Set(resolvedFolders.map((folder) => folder.id));

  const stories: Story[] = Array.isArray(raw.stories)
    ? raw.stories.flatMap((item) => {
        if (!isRecord(item) || typeof item.id !== "string") return [];
        const type = asString(item.type);
        if (!isQuestionType(type)) return [];
        const question = asString(item.question).trim();
        if (!question) return [];
        const ids = Array.isArray(item.folderIds)
          ? item.folderIds.filter((id): id is string => typeof id === "string" && folderIds.has(id))
          : [];
        return [
          {
            id: item.id,
            question,
            type,
            star: asStar(item.star),
            folderIds: ids,
            targetLabel: asString(item.targetLabel),
            createdAt: asString(item.createdAt, new Date().toISOString()),
            updatedAt: asString(item.updatedAt, new Date().toISOString()),
          },
        ];
      })
    : [];

  const storyIds = new Set(stories.map((story) => story.id));
  const applications: JobApplication[] = Array.isArray(raw.applications)
    ? raw.applications.flatMap((item) => {
        if (!isRecord(item) || typeof item.id !== "string") return [];
        const company = asString(item.company).trim();
        const roleTitle = asString(item.roleTitle).trim();
        const stage = asString(item.stage);
        if (!company || !roleTitle || !isStage(stage)) return [];
        const linked = Array.isArray(item.linkedStoryIds)
          ? item.linkedStoryIds
              .filter((id): id is string => typeof id === "string" && storyIds.has(id))
              .slice(0, MAX_LINKED_STORIES)
          : [];
        return [
          {
            id: item.id,
            company,
            roleTitle,
            dateApplied: asString(item.dateApplied),
            stage,
            notes: asString(item.notes),
            linkedStoryIds: linked,
            createdAt: asString(item.createdAt, new Date().toISOString()),
            updatedAt: asString(item.updatedAt, new Date().toISOString()),
          },
        ];
      })
    : [];

  return { profile, folders: resolvedFolders, stories, applications };
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    listeners.delete(listener);
  };
}

function getSnapshot() {
  const raw = localStorage.getItem(STORAGE_KEY) ?? "";
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    cachedState = raw ? normalize(JSON.parse(raw)) : emptyState();
  } catch {
    cachedState = emptyState();
  }
  return cachedState;
}

function getServerSnapshot() {
  return SERVER_STATE;
}

function commit(next: AppState) {
  const raw = JSON.stringify(next);
  localStorage.setItem(STORAGE_KEY, raw);
  cachedRaw = raw;
  cachedState = next;
  listeners.forEach((listener) => listener());
}

function uid(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function updateProfile(partial: Partial<UserProfile>) {
  const current = getSnapshot();
  commit({
    ...current,
    profile: {
      ...current.profile,
      ...partial,
      updatedAt: new Date().toISOString(),
    },
  });
}

function createFolder(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Give the folder a name." };
  if (trimmed.length > 48) return { error: "Keep folder names under 48 characters." };
  const current = getSnapshot();
  const duplicate = current.folders.some(
    (folder) => folder.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) return { error: "You already have a folder with that name." };
  const folder: Folder = {
    id: uid("folder"),
    name: trimmed,
    createdAt: new Date().toISOString(),
  };
  commit({ ...current, folders: [...current.folders, folder] });
  return { folder };
}

function renameFolder(id: string, name: string) {
  const trimmed = name.trim();
  if (!trimmed) return { error: "Give the folder a name." };
  const current = getSnapshot();
  const duplicate = current.folders.some(
    (folder) => folder.id !== id && folder.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (duplicate) return { error: "You already have a folder with that name." };
  commit({
    ...current,
    folders: current.folders.map((folder) =>
      folder.id === id ? { ...folder, name: trimmed } : folder,
    ),
  });
  return {};
}

function deleteFolder(id: string) {
  const current = getSnapshot();
  commit({
    ...current,
    folders: current.folders.filter((folder) => folder.id !== id),
    stories: current.stories.map((story) => ({
      ...story,
      folderIds: story.folderIds.filter((folderId) => folderId !== id),
    })),
  });
}

function saveStory(input: NewStory) {
  const current = getSnapshot();
  const now = new Date().toISOString();
  const existing = input.id ? current.stories.find((story) => story.id === input.id) : undefined;
  const story: Story = {
    id: existing?.id ?? input.id ?? uid("story"),
    question: input.question.trim(),
    type: input.type,
    star: input.star,
    folderIds: input.folderIds,
    targetLabel: input.targetLabel,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  commit({
    ...current,
    stories: existing
      ? current.stories.map((item) => (item.id === story.id ? story : item))
      : [story, ...current.stories],
  });
  return story;
}

function updateStory(
  id: string,
  partial: Partial<Pick<Story, "star" | "question" | "folderIds" | "type">>,
) {
  const current = getSnapshot();
  commit({
    ...current,
    stories: current.stories.map((story) =>
      story.id === id ? { ...story, ...partial, updatedAt: new Date().toISOString() } : story,
    ),
  });
}

function deleteStory(id: string) {
  const current = getSnapshot();
  commit({
    ...current,
    stories: current.stories.filter((story) => story.id !== id),
    applications: current.applications.map((application) => ({
      ...application,
      linkedStoryIds: application.linkedStoryIds.filter((storyId) => storyId !== id),
    })),
  });
}

function addApplication(
  input: Pick<JobApplication, "company" | "roleTitle" | "dateApplied" | "stage" | "notes">,
) {
  const current = getSnapshot();
  const now = new Date().toISOString();
  const application: JobApplication = {
    id: uid("job"),
    company: input.company.trim(),
    roleTitle: input.roleTitle.trim(),
    dateApplied: input.dateApplied,
    stage: input.stage,
    notes: input.notes,
    linkedStoryIds: [],
    createdAt: now,
    updatedAt: now,
  };
  commit({ ...current, applications: [application, ...current.applications] });
  return application;
}

function updateApplication(
  id: string,
  partial: Partial<
    Pick<
      JobApplication,
      "company" | "roleTitle" | "dateApplied" | "stage" | "notes" | "linkedStoryIds"
    >
  >,
) {
  const current = getSnapshot();
  commit({
    ...current,
    applications: current.applications.map((application) => {
      if (application.id !== id) return application;
      const company = partial.company === undefined ? application.company : partial.company.trim();
      const roleTitle =
        partial.roleTitle === undefined ? application.roleTitle : partial.roleTitle.trim();
      return {
        ...application,
        ...partial,
        company: company || application.company,
        roleTitle: roleTitle || application.roleTitle,
        linkedStoryIds: partial.linkedStoryIds
          ? partial.linkedStoryIds.slice(0, MAX_LINKED_STORIES)
          : application.linkedStoryIds,
        updatedAt: new Date().toISOString(),
      };
    }),
  });
}

function deleteApplication(id: string) {
  const current = getSnapshot();
  commit({
    ...current,
    applications: current.applications.filter((application) => application.id !== id),
  });
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo<AppContextValue>(
    () => ({
      ready: state !== SERVER_STATE,
      profile: state.profile,
      folders: state.folders,
      stories: state.stories,
      applications: state.applications,
      updateProfile,
      createFolder,
      renameFolder,
      deleteFolder,
      saveStory,
      updateStory,
      deleteStory,
      addApplication,
      updateApplication,
      deleteApplication,
    }),
    [state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
