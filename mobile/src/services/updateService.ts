import { Platform } from 'react-native';
import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Updates from 'expo-updates';
import { API_BASE_URL } from './api';

export interface AppVersionInfo {
  latestVersion: string;
  tagName: string;
  title: string;
  releaseNotes: string;
  apkUrl: string;
  apkSize: number | null;
  publishedAt: string | null;
  fallback?: boolean;
}

export interface OtaUpdateInfo {
  id: string;
  createdAt?: string;
  message?: string;
}

export type AvailableUpdate =
  | { kind: 'apk'; info: AppVersionInfo }
  | { kind: 'ota'; otaInfo: OtaUpdateInfo }
  | { kind: 'none'; reason?: 'dev' | 'web' | 'expo-go' | 'up-to-date' | 'error' };

export function isRunningInExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

export function getInstalledAppVersion(): string {
  if (Platform.OS !== 'web' && !isRunningInExpoGo() && Application.nativeApplicationVersion) {
    return Application.nativeApplicationVersion;
  }
  return Constants.expoConfig?.version || '1.0.2';
}

function parseVersionParts(version: string): number[] {
  const cleaned = String(version || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0];
  return cleaned
    .split('.')
    .slice(0, 3)
    .map((part) => {
      const n = parseInt(part.replace(/\D/g, ''), 10);
      return Number.isNaN(n) ? 0 : n;
    });
}

export function isNewerVersion(remoteVersion: string, currentVersion: string): boolean {
  const remote = parseVersionParts(remoteVersion);
  const current = parseVersionParts(currentVersion);
  const len = Math.max(remote.length, current.length, 3);
  for (let i = 0; i < len; i += 1) {
    const r = remote[i] ?? 0;
    const c = current[i] ?? 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

export async function fetchLatestAppVersion(): Promise<AppVersionInfo | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${API_BASE_URL}/api/app-version?t=${Date.now()}`, {
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as AppVersionInfo;
    if (!data || !data.latestVersion || !data.apkUrl) return null;
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAllUpdates(): Promise<AvailableUpdate> {
  if (Platform.OS === 'web') {
    return { kind: 'none', reason: 'web' };
  }
  if (__DEV__) {
    return { kind: 'none', reason: 'dev' };
  }
  if (isRunningInExpoGo()) {
    return { kind: 'none', reason: 'expo-go' };
  }

  try {
    // 1. Kiểm tra bản APK mới trước (tránh OTA tải nhầm vào bản native cũ)
    if (Platform.OS === 'android') {
      const info = await fetchLatestAppVersion();
      if (info && !info.fallback) {
        const current = getInstalledAppVersion();
        if (isNewerVersion(info.latestVersion, current)) {
          return { kind: 'apk', info };
        }
      }
    }

    // 2. Kiểm tra cập nhật OTA tức thì (EAS Update)
    if (Updates.isEnabled) {
      const ota = await Updates.checkForUpdateAsync();
      if (ota.isAvailable) {
        const manifest = ota.manifest as
          | { id?: string; createdAt?: string; metadata?: Record<string, unknown> }
          | undefined;
        const msg =
          typeof manifest?.metadata?.message === 'string' ? manifest.metadata.message : undefined;
        return {
          kind: 'ota',
          otaInfo: {
            id: manifest?.id || 'ota-latest',
            createdAt: manifest?.createdAt,
            message: msg,
          },
        };
      }
    }

    return { kind: 'none', reason: 'up-to-date' };
  } catch {
    return { kind: 'none', reason: 'error' };
  }
}

export async function applyOtaUpdate(): Promise<void> {
  await Updates.fetchUpdateAsync();
  await Updates.reloadAsync();
}

export async function downloadAndInstallApk(
  apkUrl: string,
  onProgress: (percent: number) => void
): Promise<void> {
  if (Platform.OS !== 'android') {
    throw new Error('Chỉ hỗ trợ cài đặt file APK trên Android.');
  }

  const destination = new File(Paths.cache, 'CIOs-Camera-update.apk');
  const downloaded = await File.downloadFileAsync(apkUrl, destination, {
    idempotent: true,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) {
        onProgress(Math.min(100, Math.max(0, Math.round((bytesWritten / totalBytes) * 100))));
      }
    },
  });

  if (!downloaded.exists || downloaded.size < 500_000) {
    throw new Error('File tải về không hợp lệ hoặc bị gián đoạn. Vui lòng thử lại.');
  }

  onProgress(100);

  const contentUri = downloaded.contentUri;
  if (!contentUri) {
    throw new Error('Không tạo được đường dẫn cài đặt nội bộ.');
  }

  // FLAG_GRANT_READ_URI_PERMISSION (1) | FLAG_ACTIVITY_NEW_TASK (0x10000000)
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: 1 | 0x10000000,
    type: 'application/vnd.android.package-archive',
  });
}

export async function openUnknownAppInstallSettings(): Promise<void> {
  const pkg = Application.applicationId || 'com.cios.camera';
  await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.MANAGE_UNKNOWN_APP_SOURCES, {
    data: `package:${pkg}`,
  });
}
