const GITHUB_OWNER = process.env.NEXT_PUBLIC_GITHUB_OWNER ?? 'Anos999';
const GITHUB_REPO = process.env.NEXT_PUBLIC_GITHUB_REPO ?? 'PulseScribe-releases';

export const RELEASES_REPOSITORY_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;
export const RELEASES_LATEST_URL = `${RELEASES_REPOSITORY_URL}/releases/latest`;

export function getLatestDownloadUrl(os: string | null, arch: string | null = 'x64'): string {
  const downloadsBase = `${RELEASES_LATEST_URL}/download`;
  const normalizedArch = arch === 'arm64' ? 'arm64' : 'x64';

  switch (os) {
    case 'windows':
      return `${downloadsBase}/PulseScribe-portable-win-x64.exe`;
    case 'mac':
      return `${downloadsBase}/PulseScribe-mac-${normalizedArch}.dmg`;
    default:
      return RELEASES_LATEST_URL;
  }
}
