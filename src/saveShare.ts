import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Writes a base64-encoded PNG to the cache directory and returns its file URI.
 * The caller is responsible for the lifetime of the cache file.
 */
export async function writePngToCache(base64: string, name = 'qr'): Promise<string> {
  const fileUri = `${FileSystem.cacheDirectory}${name}-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return fileUri;
}

export type SaveResult =
  | { ok: true }
  | { ok: false; reason: 'permission' | 'error'; message?: string };

export async function saveBase64ToGallery(base64: string): Promise<SaveResult> {
  try {
    const perm = await MediaLibrary.requestPermissionsAsync();
    if (!perm.granted) {
      return { ok: false, reason: 'permission' };
    }
    const fileUri = await writePngToCache(base64, 'qrforge');
    await MediaLibrary.saveToLibraryAsync(fileUri);
    return { ok: true };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return { ok: false, reason: 'error', message };
  }
}

export async function shareBase64Png(base64: string): Promise<SaveResult> {
  try {
    const available = await Sharing.isAvailableAsync();
    if (!available) {
      return {
        ok: false,
        reason: 'error',
        message: 'Sharing is not available on this device.',
      };
    }
    const fileUri = await writePngToCache(base64, 'qrforge-share');
    await Sharing.shareAsync(fileUri, {
      mimeType: 'image/png',
      dialogTitle: 'Share QR code',
      UTI: Platform.OS === 'ios' ? 'public.png' : undefined,
    });
    return { ok: true };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Unknown error';
    return { ok: false, reason: 'error', message };
  }
}
