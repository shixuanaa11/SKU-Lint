export function downloadBlob(
  data: BlobPart,
  fileName: string,
  type: string,
): void {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2_000);
}

export function downloadText(text: string, fileName: string, type = "application/json") {
  downloadBlob(text, fileName, type);
}

export function stemOf(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "");
}

export function extensionOf(fileName: string): string {
  const match = fileName.match(/\.([^.]+)$/);
  return match ? match[1].toLowerCase() : "bin";
}
