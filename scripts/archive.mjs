import archiver from "archiver";
import fs from "node:fs";

const platform = process.argv[2];
const version = process.argv[3];
const variant = process.argv[4] || "installer";

const packageJson = JSON.parse(fs.readFileSync("./package.json", "utf8"));
if (`v${packageJson.version}` !== version) {
  throw new Error("invalid release version");
}

function createArchive(outputPath, globPattern) {
  const matchedExes = fs.readdirSync("dist").filter((file) => file.endsWith(".exe"));
  if (matchedExes.length === 0) {
    throw new Error(`No executable matching ${globPattern} found in dist/`);
  }
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath).on("error", reject).on("close", resolve);
    const archive = archiver
      .create("zip")
      .on("warning", function (err) {
        reject(err);
      })
      .on("error", reject);
    archive.pipe(output);
    archive.glob(globPattern, { cwd: "dist" });
    archive.file("LICENSE", { name: "LICENSE.txt" });
    archive.file("docs/third-party-licenses.html", {
      name: "third-party-licenses.html",
    });
    archive.glob("third-party-licenses/*.txt", { cwd: "docs" });
    archive.finalize().catch(reject);
  });
}

switch (platform) {
  case "win":
    await createArchive(
      variant === "portable"
        ? `dist/release-${version}-portable.zip`
        : `dist/release-${version}-win.zip`,
      "*.exe",
    );
    break;
  default:
    throw new Error("unknown platform");
}
