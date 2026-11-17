export function labelNames(labels: { labels?: unknown } | null): string[] {
  if (!labels || !Array.isArray(labels.labels)) {
    throw new Error('Labels response was invalid.');
  }
  if (labels.labels.some((label) => typeof label !== 'string' || label.length === 0)) {
    throw new Error('Labels response was invalid.');
  }
  return labels.labels;
}
