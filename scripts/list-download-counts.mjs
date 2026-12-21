/* eslint-disable no-console */
import fs from "node:fs";
import path from "node:path";
import semver from "semver";

const apiURL =
  "https://api.github.com/repos/Takayuki-Iitsuka/ShogiHome_Tsume5million/releases?per_page=100";
const platformNames = ["win", "portable"];
const distDir = "dist";
const outputCSV = path.join(distDir, "download-counts.csv");

const response = await fetch(apiURL);
if (!response.ok) {
  throw new Error(`GitHub API request failed: ${response.status} ${response.statusText}`);
}
const releases = await response.json();
if (!Array.isArray(releases)) {
  throw new Error("Unexpected GitHub API response format");
}

let csv = `tag,published,${platformNames.join(",")},sum\n`;
releases.sort((a, b) => semver.rcompare(a.tag_name, b.tag_name));
for (const release of releases) {
  const tag = release.tag_name;
  if (tag.includes("-")) {
    // Skip pre-releases (e.g., "v1.0.0-beta")
    continue;
  }
  const published = release.published_at;
  const m = Object.fromEntries(
    release.assets
      .map((asset) => {
        const match = asset.name.match(/-([^-]+)\.zip$/);
        return match ? [match[1], asset.download_count] : null;
      })
      .filter((entry) => entry !== null),
  );
  const columns = platformNames.map((platform) => m[platform] || 0);
  const sum = columns.reduce((a, b) => a + b, 0);
  csv += `${tag},${published},${columns.join(",")},${sum}\n`;
}
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(outputCSV, csv);
console.log(`Wrote ${outputCSV}`);
