import fs from "node:fs";
import path from "node:path";
import { Releases, VersionStatus } from "@/common/version.js";
import { isDevelopment, isTest } from "@/background/proc/env.js";
import { exists } from "@/background/helpers/file.js";
import { fetch } from "@/background/helpers/http.js";
import * as semver from "semver";
import { t } from "@/common/i18n/index.js";
import { getAppLogger } from "@/background/log.js";
import { getAppVersion } from "@/background/helpers/electron.js";
import { forkGhRepository, forkGhioDomain } from "@/common/links/github.js";
import { writeFileAtomic } from "./file/atomic.js";
import { getAppPath } from "./proc/path-electron.js";

const minimumCheckIntervalMs = isDevelopment()
  ? 60 * 1000 // Dev: 1 minute
  : 24 * 60 * 60 * 1000; // Prd: 1 day

const userDir = getAppPath("userData");
const statusFilePath = path.join(userDir, "version.json");

const defaultBaseURL =
  isDevelopment() || isTest()
    ? "http://localhost:6173/"
    : `https://${forkGhioDomain}/${forkGhRepository}/`;

function getReleaseURL(baseURL: string) {
  const normalizedBase = baseURL.endsWith("/") ? baseURL : `${baseURL}/`;
  switch (process.platform) {
    case "win32":
      return new URL("release-win.json", normalizedBase).toString();
    case "darwin":
      return new URL("release-mac.json", normalizedBase).toString();
    case "linux":
      return new URL("release-linux.json", normalizedBase).toString();
    default:
      return new URL("release.json", normalizedBase).toString();
  }
}

export async function readStatus(): Promise<VersionStatus> {
  if (await exists(statusFilePath)) {
    getAppLogger().debug("version.json exists");
    const data = await fs.promises.readFile(statusFilePath, "utf8");
    const status = JSON.parse(data) as VersionStatus;
    getAppLogger().debug(`last version check status: ${JSON.stringify(status)}}`);
    return status;
  }
  getAppLogger().debug("version.json not exists");
  return {
    updatedMs: 0,
  };
}

async function writeStatus(last: VersionStatus) {
  await writeFileAtomic(statusFilePath, JSON.stringify(last, null, " "));
}

function suggestUpdate(
  releases: Releases,
  last: VersionStatus,
  notify: (message: string, url?: string) => void,
) {
  const current = semver.clean(getAppVersion());
  if (!current) {
    throw new Error("failed to get current app version");
  }

  const stable = semver.clean(releases.stable.version);
  if (!stable) {
    throw new Error("failed to get stable app version");
  }
  const knownStable = last.knownReleases && semver.clean(last.knownReleases.stable.version);

  const latest = semver.clean(releases.latest.version);
  if (!latest) {
    throw new Error("failed to get latest app version");
  }
  const knownLatest = last.knownReleases && semver.clean(last.knownReleases.latest.version);

  const stablePreferred =
    (knownStable &&
      semver.major(current) === semver.major(knownStable) &&
      semver.minor(current) <= semver.minor(knownStable)) ||
    (!knownStable && semver.lte(current, stable));
  const stableUpdated = !knownStable || semver.gt(stable, knownStable);
  const stableNotInstalled = semver.gt(stable, current);
  if (stablePreferred && stableUpdated && stableNotInstalled) {
    getAppLogger().info(`new stable version released: ${stable}`);
    notify(t.stableVersionReleased("v" + stable), releases.stable.link);
    return;
  }

  const latestPreferred = !stablePreferred;
  const latestUpdated = !knownLatest || semver.gt(latest, knownLatest);
  const latestNotInstalled = semver.gt(latest, current);
  if (latestPreferred && latestUpdated && latestNotInstalled) {
    getAppLogger().info(`new latest version released: ${latest}`);
    notify(t.latestVersionReleased("v" + latest), releases.latest.link);
    return;
  }
}

export async function checkUpdates(
  notify: (message: string, url?: string) => void,
  options?: { baseURL?: string },
) {
  const last = await readStatus();

  // check new release
  if (
    !last.knownReleases?.downloadedMs ||
    Date.now() - last.knownReleases.downloadedMs >= minimumCheckIntervalMs
  ) {
    getAppLogger().debug(`check new release`);
    const releases = JSON.parse(
      await fetch(getReleaseURL(options?.baseURL ?? defaultBaseURL)),
    ) as Releases;
    getAppLogger().debug(`release info fetched: ${JSON.stringify(releases)}}`);
    suggestUpdate(releases, last, notify);
    last.knownReleases = {
      ...releases,
      downloadedMs: Date.now(),
    };
  }

  last.updatedMs = Date.now();
  await writeStatus(last);
}
