export const QUESTION_TYPES = ["Behavioral", "Technical/Product"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const STAGES = [
  "Applied",
  "Online Assessment",
  "Recruiter Screen",
  "1st Round",
  "Final Round",
  "Offer",
  "Rejected",
] as const;
export type Stage = (typeof STAGES)[number];

export const SUGGESTED_FOLDERS = [
  "Leadership",
  "Cross-functional Conflict",
  "Product Sense",
  "Conflict Resolution",
  "Metrics & Technical",
] as const;

export type StarAnswer = {
  situation: string;
  task: string;
  action: string;
  result: string;
};

export type UserProfile = {
  resumeText: string;
  resumeFileName: string | null;
  jobDescription: string;
  updatedAt: string | null;
};

export type Folder = {
  id: string;
  name: string;
  createdAt: string;
};

export type Story = {
  id: string;
  question: string;
  type: QuestionType;
  star: StarAnswer;
  folderIds: string[];
  targetLabel: string;
  createdAt: string;
  updatedAt: string;
};

export type JobApplication = {
  id: string;
  company: string;
  roleTitle: string;
  dateApplied: string;
  stage: Stage;
  notes: string;
  linkedStoryIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type AppState = {
  profile: UserProfile;
  folders: Folder[];
  stories: Story[];
  applications: JobApplication[];
};

export type GeneratedQuestion = {
  question: string;
  type: QuestionType;
  suggestedFolder: string;
  star: StarAnswer;
};

export type DraftCard = GeneratedQuestion & {
  id: string;
  savedStoryId: string | null;
};

export const STAR_FIELDS = [
  { key: "situation", label: "Situation", letter: "S" },
  { key: "task", label: "Task", letter: "T" },
  { key: "action", label: "Action", letter: "A" },
  { key: "result", label: "Result", letter: "R" },
] as const;

export type StarField = (typeof STAR_FIELDS)[number]["key"];
