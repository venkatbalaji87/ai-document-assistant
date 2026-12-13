import fs from "node:fs/promises";
import path from "node:path";

export type StoredChunk = {
  id: string;
  documentId: string;
  documentTitle: string;
  category: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
};

const filePath = path.join(
  process.cwd(),
  "data",
  "embeddings.json"
);

export async function readChunks(): Promise<StoredChunk[]> {
  try {
    const data = await fs.readFile(filePath, "utf-8");
    return JSON.parse(data) as StoredChunk[];
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }

    throw error;
  }
}

export async function saveChunks(
  chunks: StoredChunk[]
): Promise<void> {
  await fs.writeFile(
    filePath,
    JSON.stringify(chunks, null, 2),
    "utf-8"
  );
}