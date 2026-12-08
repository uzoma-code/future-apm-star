import type { StarAnswer } from "@/lib/types";

export type ExportStory = {
  question: string;
  type: string;
  folders: string[];
  star: StarAnswer;
};

export type ExportDoc = {
  title: string;
  subtitle?: string;
  meta?: string[];
  notes?: string;
  stories: ExportStory[];
};

export function slugify(value: string) {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return slug || "apm-prep";
}

export function toMarkdown(doc: ExportDoc) {
  const lines: string[] = [`# ${doc.title}`];
  if (doc.subtitle) lines.push("", doc.subtitle);
  if (doc.meta?.length) {
    lines.push("");
    for (const item of doc.meta) lines.push(`- ${item}`);
  }
  if (doc.notes?.trim()) {
    lines.push("", "## Notes", "", doc.notes.trim());
  }
  if (doc.stories.length === 0) {
    lines.push("", "_No stories in this export yet._");
  }
  doc.stories.forEach((story, index) => {
    const tags = [story.type, ...story.folders].filter(Boolean).join(" · ");
    lines.push(
      "",
      `## ${index + 1}. ${story.question}`,
      "",
      `*${tags}*`,
      "",
      `**Situation**  `,
      story.star.situation.trim(),
      "",
      `**Task**  `,
      story.star.task.trim(),
      "",
      `**Action**  `,
      story.star.action.trim(),
      "",
      `**Result**  `,
      story.star.result.trim(),
    );
  });
  lines.push("");
  return lines.join("\n");
}

export function downloadMarkdown(filename: string, markdown: string) {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
