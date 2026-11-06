'use client';

import { useState, useEffect } from 'react';
import type { OperatingSystem } from '@/types';
import { getLatestDownloadUrl, RELEASES_LATEST_URL } from '@/lib/githubReleases';

/**
 * Derives the GitHub Release download URL for the user's operating system.
 * Filenames mirror the stable public asset names in the release workflow.
 */
function buildDownloadUrl(os: OperatingSystem, arch: 'x64' | 'arm64' = 'x64'): string {
  return getLatestDownloadUrl(os, arch);
}

function detectOS(): OperatingSystem {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent.toLowerCase();
  const platform = (navigator.platform ?? '').toLowerCase();

  if (ua.includes('win') || platform.includes('win')) return 'windows';
  if (ua.includes('mac') || platform.includes('mac')) return 'mac';
  if (ua.includes('linux') || platform.includes('linux')) return 'linux';
  return 'unknown';
}

function detectArch(): 'x64' | 'arm64' {
  // navigator.userAgentData is available in Chromium-based browsers
  const uaData = (navigator as Navigator & {
    userAgentData?: { platform: string };
  }).userAgentData;

  if (uaData?.platform) {
    const p = uaData.platform.toLowerCase();
    if (p.includes('arm') || p.includes('apple silicon')) return 'arm64';
  }

  // Fallback: check for Apple Silicon indicators in the UA string
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('arm') || ua.includes('apple m')) return 'arm64';

  return 'x64';
}

interface OSDetectionResult {
  os: OperatingSystem;
  arch: 'x64' | 'arm64';
  downloadUrl: string;
  downloadLabel: string;
  buttonIcon: 'windows' | 'apple' | 'download';
  isDetected: boolean;
}

export function useOSDetection(): OSDetectionResult {
  const [result, setResult] = useState<OSDetectionResult>({
    os: 'unknown',
    arch: 'x64',
    downloadUrl: RELEASES_LATEST_URL,
    downloadLabel: 'Download PulseScribe',
    buttonIcon: 'download',
    isDetected: false,
  });

  useEffect(() => {
    const os = detectOS();
    const arch = detectArch();
    const url = buildDownloadUrl(os, arch);

    let label: string;
    let icon: 'windows' | 'apple' | 'download';

    switch (os) {
      case 'windows':
        label = 'Download for Windows (.exe)';
        icon = 'windows';
        break;
      case 'mac':
        label = arch === 'arm64'
          ? 'Download for Mac — Apple Silicon (.dmg)'
          : 'Download for Mac — Intel (.dmg)';
        icon = 'apple';
        break;
      default:
        label = 'View All Downloads';
        icon = 'download';
    }

    setResult({ os, arch, downloadUrl: url, downloadLabel: label, buttonIcon: icon, isDetected: true });
  }, []);

  return result;
}
