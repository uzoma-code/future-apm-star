import OpenAI from "openai";
import { QUESTION_TYPES, SUGGESTED_FOLDERS, type GeneratedQuestion, type QuestionType } from "@/lib/types";

const MAX_RESUME = 20000;
const MAX_JOB = 12000;

const schema = {
  type: "object",
  additionalProperties: false,
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          question: { type: "string" },
          type: { type: "string", enum: [...QUESTION_TYPES] },
          suggestedFolder: { type: "string", enum: [...SUGGESTED_FOLDERS] },
          star: {
            type: "object",
            additionalProperties: false,
            properties: {
              situation: { type: "string" },
              task: { type: "string" },
              action: { type: "string" },
              result: { type: "string" },
            },
            required: ["situation", "task", "action", "result"],
          },
        },
        required: ["question", "type", "suggestedFolder", "star"],
      },
    },
  },
  required: ["questions"],
} as const;

function isQuestionType(value: string): value is QuestionType {
  return (QUESTION_TYPES as readonly string[]).includes(value);
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Add OPENAI_API_KEY to .env.local and restart the dev server." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a resume and a job description." }, { status: 400 });
  }

  const resumeText =
    typeof body === "object" && body && "resumeText" in body && typeof body.resumeText === "string"
      ? body.resumeText.trim()
      : "";
  const jobDescription =
    typeof body === "object" &&
    body &&
    "jobDescription" in body &&
    typeof body.jobDescription === "string"
      ? body.jobDescription.trim()
      : "";

  if (!resumeText || !jobDescription) {
    return Response.json(
      { error: "Add both your experience and a job description before generating." },
      { status: 400 },
    );
  }

  const client = new OpenAI({ apiKey });

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.6,
      max_tokens: 4500,
      messages: [
        {
          role: "system",
          content: `You coach candidates for Associate Product Manager and rotational PM interviews.
Write exactly 6 interview questions tailored to the job description, with a STAR answer drawn only from the candidate's real experience.
Include at least 3 Behavioral questions and at least 2 Technical/Product questions.
Behavioral questions cover leadership, conflict, influence, ambiguity, and collaboration.
Technical/Product questions cover product sense, prioritization, metrics, tradeoffs, and execution.
Every answer must mention specific projects, teams, tools, or scope that appear in the resume. Never invent employers, product names, or metrics.
If the resume does not include a number for the result, keep Result honest and end it with a short bracket like [Add the metric you actually moved].
Write in first person, as something the candidate can say aloud in about 90 seconds. Action should be the most specific part.
suggestedFolder must be the closest of: ${SUGGESTED_FOLDERS.join(", ")}.`,
        },
        {
          role: "user",
          content: `CANDIDATE EXPERIENCE:\n${resumeText.slice(0, MAX_RESUME)}\n\nTARGET JOB DESCRIPTION:\n${jobDescription.slice(0, MAX_JOB)}`,
        },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "apm_interview_prep",
          strict: true,
          schema,
        },
      },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return Response.json(
        { error: "The model returned an empty response. Try generating again." },
        { status: 502 },
      );
    }

    const parsed = JSON.parse(content) as { questions?: GeneratedQuestion[] };
    const questions = (parsed.questions ?? []).filter((item) => {
      return (
        item &&
        typeof item.question === "string" &&
        item.question.trim() &&
        isQuestionType(item.type) &&
        item.star &&
        ["situation", "task", "action", "result"].every(
          (key) => typeof item.star[key as keyof typeof item.star] === "string",
        )
      );
    });

    if (questions.length < 5) {
      return Response.json(
        { error: "Fewer than 5 questions came back. Try generating again." },
        { status: 502 },
      );
    }

    return Response.json({ questions: questions.slice(0, 7) });
  } catch (error) {
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    if (status === 401) {
      return Response.json(
        { error: "OpenAI rejected the API key. Update OPENAI_API_KEY in .env.local and restart." },
        { status: 401 },
      );
    }
    const message =
      error instanceof OpenAI.APIError && error.message
        ? error.message
        : "Generation failed. Check your connection and try again.";
    return Response.json({ error: message }, { status: status ?? 500 });
  }
}
