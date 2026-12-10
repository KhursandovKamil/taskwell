const ENCODED_FILE_NAME = /filename\*\s*=\s*UTF-8''([^;]+)/i;
const PLAIN_FILE_NAME = /filename\s*=\s*"?([^";]+)"?/i;

export function parseFileName(contentDisposition: string): string | null {
  const encoded = ENCODED_FILE_NAME.exec(contentDisposition);

  if (encoded) {
    return decodeURIComponent(encoded[1].trim());
  }

  return PLAIN_FILE_NAME.exec(contentDisposition)?.[1].trim() ?? null;
}
