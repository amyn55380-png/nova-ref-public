import { Platform } from 'react-native';
import { requireNativeModule } from 'expo-modules-core';

export type LocalCaseRecord = {
  caseId: string; title: string; incidentType: string; createdAt: number;
  updatedAt: number; eventCount: number; lastEventType: string; privacyMode: 'local_only';
};
export type LocalLedgerEvent = {
  sequence: number; caseId: string; eventType: string; timestamp: number;
  payloadJson: string; eventHash: string; previousHash: string;
};
export type LocalEvidenceAsset = {
  id: string; caseId: string; mimeType: string; sizeBytes: number;
  sha256: string; encryptedAtRest: true; importedAt: number;
};

type NativeVault = {
  importVideo(sourceUri: string, caseId: string): Promise<{
    id: string; caseId: string; mimeType: string; sizeBytes: number;
    sha256: string; encryptedAtRest: true; storedLocally: true;
  }>;
  listAssets(caseId: string): Promise<LocalEvidenceAsset[]>;
  deleteAsset(assetId: string): Promise<boolean>;
  verifyAsset(assetId: string): Promise<{
    assetId: string; verified: boolean; verifiedBytes: number;
    sha256: string; integrity: "valid" | "mismatch";
  }>;
  createCase(caseId: string, title: string, incidentType: string, createdAt: number): Promise<{ caseId: string; title: string; incidentType: string; createdAt: number; ledgerSequence: number }>;
  appendLedgerEvent(caseId: string, eventType: string, payloadJson: string): Promise<{
    sequence: number; eventHash: string; timestamp: number;
  }>;
  listCases(): Promise<LocalCaseRecord[]>;
  listLedgerEvents(caseId: string): Promise<LocalLedgerEvent[]>;
  verifyLedger(): Promise<{ verified: boolean; eventCount: number; headHash: string }>;
  getVaultStatus(): Promise<{
    storage: 'app-private'; encryption: 'AES-256-GCM';
    keyProtection: 'Android Keystore'; networkTransfer: 'never'; ready: boolean;
  }>;
};

function nativeVault(): NativeVault {
  if (Platform.OS !== 'android') throw new Error('The NOVA REF encrypted evidence vault is currently Android-only.');
  return requireNativeModule<NativeVault>('NovaRefMedia');
}

export const localMediaVault = {
  importVideo(sourceUri: string, caseId: string) {
    if (!/^(content|file):\/\//i.test(sourceUri)) throw new Error('A local Android video URI is required.');
    if (!caseId.trim()) throw new Error('A case identifier is required.');
    return nativeVault().importVideo(sourceUri, caseId);
  },
  listAssets(caseId = '') { return nativeVault().listAssets(caseId); },
  deleteAsset(assetId: string) { return nativeVault().deleteAsset(assetId); },
  verifyAsset(assetId: string) { return nativeVault().verifyAsset(assetId); },
  createCase(caseId: string, title: string, incidentType: string, createdAt = Date.now()) {
    if (!caseId.trim() || !title.trim()) throw new Error('A case ID and title are required.');
    return nativeVault().createCase(caseId, title, incidentType, createdAt);
  },
  appendLedgerEvent(caseId: string, eventType: string, payload: Record<string, unknown>) {
    return nativeVault().appendLedgerEvent(caseId, eventType, JSON.stringify(payload));
  },
  listCases() { return nativeVault().listCases(); },
  listLedgerEvents(caseId: string) { return nativeVault().listLedgerEvents(caseId); },
  verifyLedger() { return nativeVault().verifyLedger(); },
  getStatus() { return nativeVault().getVaultStatus(); },
};
