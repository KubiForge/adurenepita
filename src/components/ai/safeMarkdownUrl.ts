export function isSafeMarkdownUrl(value: string): boolean {
  try {
    const protocol = new URL(value).protocol.toLowerCase();
    return ['https:', 'mailto:', 'tel:'].includes(protocol);
  } catch {
    return false;
  }
}
