import { requireNativeModule } from 'expo-modules-core';

export type LocalEvidenceAsset = {
  id: string;
  caseId: string;
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  encryptedAtRest: true;
  importedAt: number;
};

type NativeVault = {
  importVideo(sourceUri: string, caseId: string): Promise<{
    id: string; caseId: string; mimeType: string; sizeBytes: number;
    sha256: string; encryptedAtRest: true; storedLocally: true;
  }>;
  listAssets(caseId: string): Promise<LocalEvidenceAsset[]>;
  deleteAsset(assetId: string): Promise<boolean>;
  getVaultStatus(): Promise<{
    storage: 'app-private'; encryption: 'AES-256-GCM';
    keyProtection: 'Android Keystore'; networkTransfer: 'never'; ready: boolean;
  }>;
};

const NativeVaultModule = requireNativeModule<NativeVault>('NovaRefMedia');

export const localMediaVault = {
  importVideo(sourceUri: string, caseId: string) {
    if (!/^(content|file):\/\//i.test(sourceUri)) throw new Error('A local Android video URI is required.');
    if (!caseId.trim()) throw new Error('A case identifier is required.');
    return NativeVaultModule.importVideo(sourceUri, caseId);
  },
  listAssets(caseId = '') { return NativeVaultModule.listAssets(caseId); },
  deleteAsset(assetId: string) { return NativeVaultModule.deleteAsset(assetId); },
  getStatus() { return NativeVaultModule.getVaultStatus(); },
};
