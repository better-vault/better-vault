"use client";

import { useEffect, useState } from "react";
import { formatSize, type Installer, type Platform } from "@/lib/site/installers";

const PLATFORM_NAMES: Record<Platform, string> = {
  mac: "macOS",
  windows: "Windows",
  linux: "Linux",
};

interface Detected {
  platform: Platform;
  arch: "arm64" | "x64" | null;
}

/** The visitor's system, from the browser. Unknown systems (phones, say) get null. */
async function detect(): Promise<Detected | null> {
  const nav = navigator as Navigator & {
    userAgentData?: {
      platform?: string;
      getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>;
    };
  };
  const platformName = (nav.userAgentData?.platform || nav.userAgent).toLowerCase();
  if (/android|iphone|ipad/.test(nav.userAgent.toLowerCase())) return null;
  const platform: Platform | null = platformName.includes("mac")
    ? "mac"
    : platformName.includes("win")
      ? "windows"
      : platformName.includes("linux")
        ? "linux"
        : null;
  if (!platform) return null;
  // Chromium browsers report the CPU; Safari and Firefox do not.
  let arch: Detected["arch"] = null;
  try {
    const values = await nav.userAgentData?.getHighEntropyValues?.(["architecture"]);
    if (values?.architecture === "arm") arch = "arm64";
    else if (values?.architecture === "x86") arch = "x64";
  } catch {
    arch = null;
  }
  return { platform, arch };
}

/** The installer for a system: on a Mac, Apple silicon unless the browser says Intel. */
function pick(installers: Installer[], detected: Detected): Installer | undefined {
  const own = installers.filter((installer) => installer.platform === detected.platform);
  if (detected.platform === "linux")
    return own.find((i) => i.kind === "AppImage" && i.arch === (detected.arch ?? "x64")) ?? own[0];
  return own.find((i) => i.arch === (detected.arch ?? "arm64")) ?? own[0];
}

/**
 * The large button at the top of the download page. It offers the installer
 * for the visitor's system. macOS is the initial selection, and unknown
 * systems can choose from the complete list below.
 */
export function DownloadButton({
  installers,
  version,
}: {
  installers: Installer[];
  version: string;
}) {
  const [detected, setDetected] = useState<Detected | null>({ platform: "mac", arch: "arm64" });

  useEffect(() => {
    let live = true;
    void detect().then((result) => {
      if (live) setDetected(result);
    });
    return () => {
      live = false;
    };
  }, []);

  const installer = detected ? pick(installers, detected) : undefined;

  return (
    <div className="download-hero-action">
      <a href={installer?.url ?? "#all-downloads"} className="site-button site-button-large">
        {installer ? `Download for ${PLATFORM_NAMES[installer.platform]}` : "Choose your system"}
      </a>
      <p>
        {installer && `${installer.label}, ${formatSize(installer.bytes)}. `}
        {version && `Version ${version}, `}free and open source.
      </p>
    </div>
  );
}
