// Native: pick a file with the system document picker and read it as text.
// (Web version: pickTextFile.web.ts uses a file input.)
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

export type PickedTextFile = { name: string; text: string };

/** Resolves to null when the user cancels. */
export async function pickTextFile(mimeTypes: string[]): Promise<PickedTextFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: mimeTypes,
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  return { name: asset.name, text: await new File(asset.uri).text() };
}
