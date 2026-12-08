import { extractText } from "unpdf";

const MAX_BYTES = 8 * 1024 * 1024;

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload a PDF or TXT resume." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Upload a PDF or TXT resume." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json(
      { error: "That file is over 8 MB. Upload a smaller resume or paste the text." },
      { status: 400 },
    );
  }

  const name = file.name.toLowerCase();
  const isText = name.endsWith(".txt") || file.type.startsWith("text/");
  const isPdf = name.endsWith(".pdf") || file.type === "application/pdf";

  if (!isText && !isPdf) {
    return Response.json(
      { error: "Use a PDF or TXT file, or paste your experience into the box." },
      { status: 400 },
    );
  }

  try {
    if (isText) {
      const text = (await file.text()).replace(/\u0000/g, "").trim();
      if (!text) {
        return Response.json({ error: "That text file is empty." }, { status: 400 });
      }
      return Response.json({ text });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const { text } = await extractText(bytes, { mergePages: true });
    const cleaned = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    if (!cleaned) {
      return Response.json(
        { error: "No readable text was found in that PDF. Paste your experience instead." },
        { status: 400 },
      );
    }
    return Response.json({ text: cleaned });
  } catch {
    return Response.json(
      { error: "That file could not be read. Paste your experience into the box." },
      { status: 500 },
    );
  }
}
