import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL;
export const geminiEmbeddingModel =
  process.env.GEMINI_EMBEDDING_MODEL ?? "gemini-embedding-001";

if (!apiKey) {
  throw new Error("GEMINI_API_KEY is missing");
}

if (!model) {
  throw new Error("GEMINI_MODEL is missing");
}

export const geminiModel = model;

export const gemini = new GoogleGenAI({
  apiKey,
});
