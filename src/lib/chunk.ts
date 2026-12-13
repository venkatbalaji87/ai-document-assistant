export function splitIntoChunks(
  text: string,
  chunkSize = 60,
  overlap = 10
): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];

  let start = 0;

  while (start < words.length) {
    const end = Math.min(
      start + chunkSize,
      words.length
    );

    chunks.push(
      words.slice(start, end).join(" ")
    );

    if (end === words.length) break;

    start += chunkSize - overlap;
  }

  return chunks;
}