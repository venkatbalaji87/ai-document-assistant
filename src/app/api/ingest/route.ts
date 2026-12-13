import { NextResponse } from "next/server";

import { gemini, geminiEmbeddingModel } from "@/lib/gemini";
import { splitIntoChunks } from "@/lib/chunk";
import {
  readChunks,
  saveChunks,
  type StoredChunk,
} from "@/lib/storage";

import documents from "../../../../data/documents.json";

type Document = {
  id: string;
  title: string;
  category: string;
  content: string;
};

export async function POST() {
  try {
    const allDocuments =
      documents as Document[];

    const existingChunks = await readChunks();

    const newChunks: StoredChunk[] = [];

    for (const document of allDocuments) {
      const textChunks = splitIntoChunks(
        document.content
      );

      const embeddingResponse = await gemini.models.embedContent({
        model: geminiEmbeddingModel,
        contents: textChunks,
      });

      const embeddings = embeddingResponse.embeddings;
      if (!embeddings || embeddings.length !== textChunks.length) {
        throw new Error("Gemini returned an incomplete embedding response");
      }

      for (let i = 0; i < textChunks.length; i++) {
        const embedding = embeddings[i]?.values;
        if (!embedding) {
          throw new Error(`Gemini returned no embedding for chunk ${i}`);
        }

        newChunks.push({
          id: `${document.id}-CHUNK-${i + 1}`,
          documentId: document.id,
          documentTitle: document.title,
          category: document.category,
          chunkIndex: i,
          content: textChunks[i],
          embedding,
        });
      }
    }

    // Replace the previous index with a fresh index
    await saveChunks(newChunks);

    return NextResponse.json({
      message: "Documents indexed successfully",
      documentsProcessed: allDocuments.length,
      chunksCreated: newChunks.length,
      previousChunks: existingChunks.length,
    });
  } catch (error) {
    console.error("Ingestion error:", error);

    return NextResponse.json(
      { error: "Document ingestion failed" },
      { status: 500 }
    );
  }
}