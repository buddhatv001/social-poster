export function pickCaption(captions: string[], accountId: number, dayIndex: number): string {
  if (captions.length === 0) return "";
  return captions[(accountId + dayIndex) % captions.length];
}

export function renderCaption(
  template: string,
  pools: Record<string, string[]>,
): string {
  return template.replace(/\{(\w+)\}/g, (full, key: string) => {
    const arr = pools[key];
    if (!arr || arr.length === 0) return full;
    return arr[Math.floor(Math.random() * arr.length)];
  });
}
