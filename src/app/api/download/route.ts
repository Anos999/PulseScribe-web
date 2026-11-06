import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { getLatestDownloadUrl } from '@/lib/githubReleases';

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

  const downloadUrl = getLatestDownloadUrl(os, arch);

  // Optional: log download analytics here
  console.log(`[download] os=${os ?? 'unknown'} arch=${arch ?? 'x64'} → ${downloadUrl}`);

  return NextResponse.redirect(downloadUrl, { status: 302 });
}
