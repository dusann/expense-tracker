// Native: write the file to the cache directory and open the system share sheet.
// (Web version: shareFile.web.ts downloads it instead.)
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { t } from '@expense-tracker/core/i18n';

export type ShareableFile = {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
  /** iOS Uniform Type Identifier, e.g. 'org.openxmlformats.spreadsheetml.sheet'. */
  uti?: string;
};

export async function shareFile({ bytes, fileName, mimeType, uti }: ShareableFile): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(bytes);
  if (!(await Sharing.isAvailableAsync())) throw new Error(t('exporting.sharingUnavailable'));
  await Sharing.shareAsync(file.uri, { mimeType, UTI: uti, dialogTitle: fileName });
}
