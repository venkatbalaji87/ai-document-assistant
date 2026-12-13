"use client";

import { useState } from "react";

type Source = {
  documentId: string;
  documentTitle: string;
  category: string;
  chunkIndex: number;
  similarity: number;
};

export default function Home() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);
  const [ingesting, setIngesting] = useState(false);
  const [message, setMessage] = useState("");

  async function ingestDocuments() {
    setIngesting(true);
    setMessage("");

    try {
      const response = await fetch("/api/ingest", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ingestion failed");
      }

      setMessage(
        `${data.documentsProcessed} documents processed. ${data.chunksCreated} chunks indexed successfully.`
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to process documents"
      );
    } finally {
      setIngesting(false);
    }
  }

  async function askQuestion() {
    if (!question.trim()) return;

    setLoading(true);
    setAnswer("");
    setSources([]);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Question failed");
      }

      setAnswer(data.answer);
      setSources(data.sources || []);
    } catch (error) {
      setAnswer(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-3xl space-y-6">

        <header>
          <h1 className="text-3xl font-bold text-slate-900">
            AI Document Assistant
          </h1>

          <p className="mt-2 text-slate-600">
            Ask questions using our educational knowledge base.
          </p>
        </header>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">
            Step 1: Index Documents
          </h2>

          <p className="mt-2 text-sm text-slate-600">
            Generate embeddings and store document chunks.
          </p>

          <button
            onClick={ingestDocuments}
            disabled={ingesting}
            className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 text-white disabled:opacity-50"
          >
            {ingesting ? "Processing..." : "Process Documents"}
          </button>

          {message && (
            <p className="mt-3 text-sm text-green-700">
              {message}
            </p>
          )}
        </section>

        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">
            Step 2: Ask a Question
          </h2>

          <textarea
            rows={4}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Example: What is the difference between useState and useEffect?"
            className="mt-4 w-full rounded-lg border p-3 text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <button
            onClick={askQuestion}
            disabled={loading || !question.trim()}
            className="mt-4 rounded-lg bg-black px-5 py-3 text-white disabled:opacity-50"
          >
            {loading ? "Searching..." : "Ask AI"}
          </button>
        </section>

        {answer && (
          <section className="rounded-xl border bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">
              AI Answer
            </h2>

            <p className="mt-3 whitespace-pre-wrap leading-7 text-slate-700">
              {answer}
            </p>

            <div className="mt-6 border-t pt-4">
              <h3 className="font-semibold">
                Retrieved Sources
              </h3>

              <div className="mt-3 space-y-3">
                {sources.map((source, index) => (
                  <div
                    key={`${source.documentId}-${source.chunkIndex}`}
                    className="rounded-lg bg-slate-50 p-3"
                  >
                    <p className="font-medium text-slate-800">
                      {index + 1}. {source.documentTitle}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Category: {source.category}
                    </p>

                    <p className="text-sm text-slate-500">
                      Similarity: {source.similarity}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}