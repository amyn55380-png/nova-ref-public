import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import type { ImagePickerAsset } from 'expo-image-picker';

export type LocalEvidenceRecord = {
  id: string;
  case_id: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  uri: string;
};

const MANIFEST_KEY = 'nova-ref:local-evidence:v1';
const DIRECTORY_NAME = 'nova-ref-evidence';
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_MIME = new Set(['video/mp4', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp']);

function safeName(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'evidence';
}

async function readManifest(): Promise<LocalEvidenceRecord[]> {
  const raw = await AsyncStorage.getItem(MANIFEST_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is LocalEvidenceRecord =>
      !!item && typeof item === 'object' &&
      typeof (item as LocalEvidenceRecord).id === 'string' &&
      typeof (item as LocalEvidenceRecord).case_id === 'string' &&
      typeof (item as LocalEvidenceRecord).uri === 'string'
    ) : [];
  } catch {
    return [];
  }
}

/**
 * Copies picker assets into the app's persistent Documents directory.
 * This function performs filesystem operations only: it never calls fetch,
 * Supabase Storage, an Edge Function, or an external AI provider.
 */
export async function saveLocalEvidence(
  caseId: string,
  assets: ImagePickerAsset[],
): Promise<LocalEvidenceRecord[]> {
  if (!FileSystem.documentDirectory) throw new Error('LOCAL_DOCUMENTS_UNAVAILABLE');
  const directory = FileSystem.documentDirectory + DIRECTORY_NAME + '/';
  const directoryInfo = await FileSystem.getInfoAsync(directory);
  if (!directoryInfo.exists) {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
  }

  const existing = await readManifest();
  const created: LocalEvidenceRecord[] = [];
  let totalBytes = 0;

  try {
    for (let index = 0; index < assets.length; index += 1) {
      const asset = assets[index];
      const originalName = safeName(asset.fileName || asset.uri.split('/').pop() || 'evidence');
      const mime = asset.mimeType || (
        originalName.toLowerCase().endsWith('.mp4') ? 'video/mp4' :
        originalName.toLowerCase().endsWith('.mov') ? 'video/quicktime' :
        originalName.toLowerCase().endsWith('.png') ? 'image/png' :
        originalName.toLowerCase().endsWith('.webp') ? 'image/webp' : 'image/jpeg'
      );
      if (!ALLOWED_MIME.has(mime)) throw new Error('UNSUPPORTED_EVIDENCE_TYPE: ' + originalName);

      const id = caseId + '-' + Date.now() + '-' + index + '-' + Math.random().toString(36).slice(2, 9);
      const destination = directory + id + '-' + originalName;
      await FileSystem.copyAsync({ from: asset.uri, to: destination });
      const info = await FileSystem.getInfoAsync(destination);
      if (!info.exists || !info.size || info.size < 1 || info.size > MAX_FILE_BYTES) {
        await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});
        throw new Error('INVALID_LOCAL_EVIDENCE_SIZE: ' + originalName);
      }
      totalBytes += info.size;
      if (totalBytes > MAX_FILE_BYTES) {
        await FileSystem.deleteAsync(destination, { idempotent: true }).catch(() => {});
        throw new Error('LOCAL_EVIDENCE_TOTAL_EXCEEDS_50_MB');
      }
      created.push({
        id,
        case_id: caseId,
        original_filename: originalName,
        mime_type: mime,
        size_bytes: info.size,
        created_at: new Date().toISOString(),
        uri: destination,
      });
    }
    await AsyncStorage.setItem(MANIFEST_KEY, JSON.stringify([...existing, ...created]));
    return created;
  } catch (error) {
    await Promise.all(created.map(item => FileSystem.deleteAsync(item.uri, { idempotent: true }).catch(() => {})));
    throw error;
  }
}

export async function listLocalEvidence(caseId: string): Promise<LocalEvidenceRecord[]> {
  const records = await readManifest();
  const matching = records.filter(item => item.case_id === caseId);
  const verified: LocalEvidenceRecord[] = [];
  for (const item of matching) {
    const info = await FileSystem.getInfoAsync(item.uri);
    if (info.exists && info.size && info.size > 0) verified.push({ ...item, size_bytes: info.size });
  }
  return verified;
}
