import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/download?os=windows|mac&arch=x64|arm64
 *
 * Resolves the correct GitHub Release download URL for the requested platform
 * and redirects the user to it. This proxy layer means we can change the
 * GitHub repo or rename artifacts without updating the desktop app's hardcoded
 * URLs — every download flows through this single endpoint.
 *
 * Also serves as an analytics hook: log the ?os and ?arch parameters to your
 * analytics pipeline here before issuing the redirect.
 *
 * Response: 302 redirect to the GitHub Release asset URL
 */

const GITHUB_OWNER = process.env.NEXT_PUBLIC_GITHUB_OWNER ?? 'pulsescribe';
const GITHUB_REPO = process.env.NEXT_PUBLIC_GITHUB_REPO ?? 'pulsescribe';
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION ?? '0.1.0';

const RELEASES_BASE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${APP_VERSION}`;
const RELEASES_LATEST = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

function resolveAssetUrl(
  os: string | null,
  arch: string | null
): string {
  const normalizedArch = arch === 'arm64' ? 'arm64' : 'x64';

  switch (os) {
    case 'windows':
      return `${RELEASES_BASE}/PulseScribe-${APP_VERSION}-portable-win-x64.exe`;
    case 'mac':
      return `${RELEASES_BASE}/PulseScribe-${APP_VERSION}-mac-${normalizedArch}.dmg`;
    default:
      return RELEASES_LATEST;
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const os = searchParams.get('os');
  const arch = searchParams.get('arch');

  // Basic validation — prevent open redirect by only allowing known OS values
  const allowedOS = ['windows', 'mac', null];
  if (!allowedOS.includes(os)) {
    return NextResponse.json(
      { error: 'Invalid os parameter. Must be "windows" or "mac".' },
      { status: 400 }
    );
  }

  const downloadUrl = resolveAssetUrl(os, arch);

  // Optional: log download analytics here
  console.log(`[download] os=${os ?? 'unknown'} arch=${arch ?? 'x64'} → ${downloadUrl}`);

  return NextResponse.redirect(downloadUrl, { status: 302 });
}
