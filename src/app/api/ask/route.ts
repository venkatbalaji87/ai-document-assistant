import { NextResponse } from "next/server";
import { z } from "zod";

import {
  gemini,
  geminiEmbeddingModel,
  geminiModel,
} from "@/lib/gemini";
import { readChunks } from "@/lib/storage";
import { cosineSimilarity } from "@/lib/similarity";

const schema = z.object({
  question: z.string().min(1).max(2000),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question" },
        { status: 400 }
      );
    }

    const question = parsed.data.question;

    // STEP 1: Read stored chunks
    const chunks = await readChunks();

    if (chunks.length === 0) {
      return NextResponse.json(
        {
          error: "No documents indexed. Run ingestion first.",
        },
        { status: 400 }
      );
    }

    // STEP 2: Generate query embedding
    const embeddingResponse = await gemini.models.embedContent({
      model: geminiEmbeddingModel,
      contents: question,
    });

    const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;
    if (!queryEmbedding) {
      throw new Error("Gemini returned no query embedding");
    }

    // STEP 3: Calculate similarity
    const rankedResults = chunks.map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(
        queryEmbedding,
        chunk.embedding
      ),
    }));

    // STEP 4: Sort by similarity
    rankedResults.sort(
      (a, b) => b.score - a.score
    );

    // STEP 5: Retrieve Top 3 chunks
    const topResults = rankedResults.slice(0, 3);

    // STEP 6: Prepare context
    const context = topResults
      .map(
        (item, index) =>
          `[Source ${index + 1}: ${item.documentTitle}]\n${item.content}`
      )
      .join("\n\n");

    // STEP 7: Send context to LLM
    const response = await gemini.models.generateContent({
      model: geminiModel,
      config: {
        systemInstruction: `
        You are an educational AI assistant.

        Answer the user's question using the supplied
        reference information.

        If the reference information does not contain
        the answer, clearly say that you do not have
        sufficient information.

        Do not invent facts.

        Explain concepts in simple language.
      `,
      },
      contents: `
        REFERENCE INFORMATION:

        ${context}

        USER QUESTION:

        ${question}
      `,
    });
    const answer = response.text;
    if (!answer) {
      throw new Error("Gemini returned no answer");
    }

    // STEP 8: Return answer and sources
    return NextResponse.json({
      answer,

      sources: topResults.map((item) => ({
        documentId: item.documentId,
        documentTitle: item.documentTitle,
        category: item.category,
        chunkIndex: item.chunkIndex,
        similarity: Number(item.score.toFixed(4)),
      })),
    });
  } catch (error) {
    console.error("RAG error:", error);

    return NextResponse.json(
      { error: "Unable to generate an answer" },
      { status: 500 }
    );
  }
}