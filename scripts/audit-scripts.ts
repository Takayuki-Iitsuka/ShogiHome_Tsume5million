import fs from "node:fs";
import path from "node:path";

type LifecycleScriptRule = {
  preinstall?: RegExp;
  install?: RegExp;
  postinstall?: RegExp;
  requirePostinstall?: boolean;
};

// 許可するライフサイクルスクリプトの厳格なホワイトリスト。
// .npmrc の ignore-scripts=true と併用し、未承認パッケージの自動実行スクリプト混入を検知する。
const allowedLifecycleScripts: Record<string, LifecycleScriptRule> = {
  esbuild: {
    postinstall: /^node install\.js$/,
    requirePostinstall: true,
  },
  // The postinstall was introduced in v1.6.0 and removed in newer versions (e.g., v1.13.0).
  "unrs-resolver": {
    postinstall: /^napi-postinstall unrs-resolver [\w.-]+ check$/,
  },
  // electron-builder の Windows 依存。ignore-scripts=true 環境下では自動実行されない。
  "electron-winstaller": {
    install: /^node \.\/script\/select-7z-arch\.js$/,
  },
};

function checkLifecycleScript(
  pkgLabel: string,
  hook: "preinstall" | "install" | "postinstall",
  script: string | undefined,
  pattern: RegExp | undefined,
  required = false,
) {
  if (!script) {
    if (required) {
      throw new Error(`Package ${pkgLabel} is missing expected ${hook} script`);
    }
    return;
  }
  if (!pattern || !pattern.test(script)) {
    throw new Error(`Package ${pkgLabel} has unexpected ${hook} script: ${script}`);
  }
}

function checkPackageJson(packageJsonPath: string) {
  if (!fs.existsSync(packageJsonPath)) {
    return;
  }
  const stat = fs.statSync(packageJsonPath);
  if (!stat.isFile()) {
    return;
  }
  const packageJson = fs.readFileSync(packageJsonPath, "utf-8");
  const { name, version, scripts } = JSON.parse(packageJson) as {
    name?: string;
    version?: string;
    scripts?: {
      preinstall?: string;
      install?: string;
      postinstall?: string;
    };
  };
  if (!name) {
    return;
  }

  const pkgLabel = `${name}@${version ?? "unknown"} (${packageJsonPath})`;
  const rule = allowedLifecycleScripts[name];

  checkLifecycleScript(pkgLabel, "preinstall", scripts?.preinstall, rule?.preinstall);
  checkLifecycleScript(pkgLabel, "install", scripts?.install, rule?.install);
  checkLifecycleScript(
    pkgLabel,
    "postinstall",
    scripts?.postinstall,
    rule?.postinstall,
    Boolean(rule?.requirePostinstall),
  );
}

function scanNodeModules(nodeModulesDir: string) {
  if (!fs.existsSync(nodeModulesDir)) {
    return;
  }
  const entries = fs.readdirSync(nodeModulesDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") || (!entry.isDirectory() && !entry.isSymbolicLink())) {
      continue;
    }
    const entryPath = path.join(nodeModulesDir, entry.name);
    if (entry.name.startsWith("@")) {
      const scopedEntries = fs.readdirSync(entryPath, { withFileTypes: true });
      for (const scoped of scopedEntries) {
        if (scoped.name.startsWith(".") || (!scoped.isDirectory() && !scoped.isSymbolicLink())) {
          continue;
        }
        const pkgDir = path.join(entryPath, scoped.name);
        checkPackageJson(path.join(pkgDir, "package.json"));
        scanNodeModules(path.join(pkgDir, "node_modules"));
      }
      continue;
    }
    checkPackageJson(path.join(entryPath, "package.json"));
    scanNodeModules(path.join(entryPath, "node_modules"));
  }
}

scanNodeModules("node_modules");
