import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/ChiBao206/Cios/releases/latest';
const DEFAULT_APK_URL =
  'https://github.com/ChiBao206/Cios/releases/latest/download/CIOs-Camera.apk';

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  assets?: GitHubAsset[];
}

function normalizeVersion(raw?: string): string {
  const cleaned = String(raw || '').trim().replace(/^v/i, '');
  const match = cleaned.match(/\d+(?:\.\d+){0,2}/);
  return match ? match[0] : '1.0.0';
}

export async function GET() {
  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'CIOs-Camera-App',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`github_status_${res.status}`);
    }

    const data = (await res.json()) as GitHubReleaseResponse;
    const apkAsset = Array.isArray(data.assets)
      ? data.assets.find((asset) => String(asset.name || '').toLowerCase().endsWith('.apk'))
      : undefined;

    const tagName = data.tag_name || 'v1.0.2';
    const latestVersion = normalizeVersion(tagName);

    return NextResponse.json(
      {
        latestVersion,
        tagName,
        title: data.name || `CIOs Camera ${tagName}`,
        releaseNotes:
          (data.body || '').trim() ||
          'Cập nhật hiệu năng, giao diện và tính năng mới nhất cho ứng dụng CIOs Camera.',
        apkUrl: apkAsset?.browser_download_url || DEFAULT_APK_URL,
        apkSize: apkAsset?.size || null,
        publishedAt: data.published_at || null,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=90, stale-while-revalidate=180',
        },
      }
    );
  } catch {
    return NextResponse.json(
      {
        latestVersion: '1.0.2',
        tagName: 'v1.0.2',
        title: 'CIOs Camera v1.0.2',
        releaseNotes: 'Phiên bản ổn định hiện tại.',
        apkUrl: DEFAULT_APK_URL,
        apkSize: null,
        publishedAt: null,
        fallback: true,
      },
      {
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}
