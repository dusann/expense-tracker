// Web: there is no share sheet for files, so download it.
import type { ShareableFile } from './shareFile';

export type { ShareableFile } from './shareFile';

export async function shareFile({ bytes, fileName, mimeType }: ShareableFile): Promise<void> {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before releasing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
