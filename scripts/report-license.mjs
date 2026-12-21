import fs from "node:fs";
import path from "node:path";
import { init } from "license-checker";

const rootDir = "./docs";
const licenseFileDir = "third-party-licenses";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function writeHeader(stream) {
  stream.write(`<!DOCTYPE html>`);
  stream.write(`<html>`);
  stream.write(`<head><meta charset="utf-8"></head>`);
  stream.write(`<body>`);
  stream.write(`<table border="1px">`);
  stream.write(`<tr>`);
  stream.write(`<th>Library</th>`);
  stream.write(`<th>License</th>`);
  stream.write(`<th>Publisher</th>`);
  stream.write(`<th>Repository</th>`);
  stream.write(`</tr>`);
}

function writeRow(index, stream, fullName, props) {
  const m = fullName.match(/^(.+)@[^@]+$/);
  const name = escapeHtml(m ? m[1] : fullName);
  const licenses = escapeHtml(props.licenses || "");
  const publisher = escapeHtml(props.publisher || "");
  stream.write(`<tr>`);
  stream.write(`<td>${name}</td>`);
  if (props.licenseFile) {
    const fileName = index + ".txt";
    fs.copyFileSync(props.licenseFile, path.join(rootDir, licenseFileDir, fileName));
    stream.write(`<td><a href="${licenseFileDir}/${fileName}">${licenses}</a></td>`);
  } else {
    stream.write(`<td>${licenses}</td>`);
  }
  stream.write(`<td>${publisher}</td>`);
  stream.write(`<td>`);
  if (props.repository) {
    const repo = escapeHtml(props.repository);
    stream.write(`<a href="${repo}">${repo}</a>`);
  }
  stream.write(`</td>`);
  stream.write(`</tr>`);
}

function writeFooter(stream) {
  stream.write(`</table>`);
  stream.write(`</body>`);
  stream.write(`</html>`);
  stream.end();
}

const packages = await new Promise((resolve, reject) => {
  init(
    {
      start: "./",
      production: true,
      excludePrivatePackages: true,
      relativeLicensePath: true,
      onlyAllow: "MIT;ISC;Apache-2.0;BSD-2-Clause;BSD-3-Clause;0BSD;BlueOak-1.0.0",
    },
    (err, result) => {
      if (err) {
        reject(err);
      } else {
        resolve(result);
      }
    },
  );
});

const licenseDirPath = path.join(rootDir, licenseFileDir);
if (fs.existsSync(licenseDirPath)) {
  fs.rmSync(licenseDirPath, { recursive: true });
}
fs.mkdirSync(licenseDirPath, { recursive: true });

const stream = fs.createWriteStream(path.join(rootDir, "third-party-licenses.html"));
const finished = new Promise((resolve, reject) => {
  stream.on("finish", resolve);
  stream.on("error", reject);
});
writeHeader(stream);
let index = 0;
Object.entries(packages)
  .sort(([a], [b]) => a.localeCompare(b))
  .forEach(([name, props]) => {
    writeRow(index, stream, name, props);
    index += 1;
  });
writeFooter(stream);
await finished;
