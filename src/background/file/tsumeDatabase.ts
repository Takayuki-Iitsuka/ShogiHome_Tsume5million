import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";
import { getAppLogger } from "@/background/log.js";
import {
  MAX_TSUME_QUERY_LINES,
  normalizeSfen,
  tsumeMateCounts,
  TsumeRandomLinesResult,
} from "@/common/tsume.js";

const UINT32_MAX = 0xffffffff;
const READ_CHUNK_SIZE = 256 * 1024;
const ESTIMATED_BYTES_PER_LINE = 72;
const MIN_INITIAL_CAPACITY = 1024;
const MAX_CACHE_ENTRIES = tsumeMateCounts.length;

// 行頭バイトオフセットの一覧と、ファイル更新検知用メタデータをまとめて保持する。
// 4GiB未満のファイル（78MB級）では Uint32Array（4B/行）を使い、常駐メモリを半減させる。
type OffsetArray = Uint32Array | Float64Array;

type TsumeIndex = {
  offsets: OffsetArray;
  fileSize: number;
  mtimeMs: number;
};

// ファイルパスごとのインデックス（LRU 上限付きメモリキャッシュ）。
const indexCache = new Map<string, TsumeIndex>();

// 構築中のインデックスをファイルパスごとに共有し、同時呼び出しでの二重走査を防ぐ。
const buildingPromises = new Map<string, Promise<TsumeIndex>>();

// clearIndexCache 呼び出しと in-flight 構築の競合を防ぐ世代カウンタ。
let cacheGeneration = 0;

function normalizeCacheKey(filePath: string): string {
  const resolved = path.resolve(filePath);
  return process.platform === "win32" ? resolved.toLowerCase() : resolved;
}

function setCachedIndex(key: string, index: TsumeIndex): void {
  // 既存キーを削除して再挿入することで Map の挿入順を LRU 順として維持する。
  indexCache.delete(key);
  indexCache.set(key, index);
  while (indexCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = indexCache.keys().next().value;
    if (oldestKey !== undefined) {
      indexCache.delete(oldestKey);
    }
  }
}

/**
 * 指定ファイルの行頭オフセットインデックスを取得する。
 * キャッシュ済みでもファイルサイズ・更新時刻が変化していれば自動的に再構築する。
 */
async function loadIndex(filePath: string): Promise<TsumeIndex> {
  const key = normalizeCacheKey(filePath);
  const stat = await fs.stat(filePath);
  const cached = indexCache.get(key);
  if (cached && cached.fileSize === stat.size && cached.mtimeMs === stat.mtimeMs) {
    // LRU 順序を更新
    setCachedIndex(key, cached);
    return cached;
  }
  if (cached) {
    indexCache.delete(key);
  }

  const inFlight = buildingPromises.get(key);
  if (inFlight) {
    return inFlight;
  }

  const generation = cacheGeneration;
  getAppLogger().debug("tsume index: build start: [%s]", filePath);
  const beginTime = Date.now();
  const promise = scanOffsets(filePath, stat.size, stat.mtimeMs)
    .then((index) => {
      if (generation === cacheGeneration) {
        setCachedIndex(key, index);
      }
      getAppLogger().debug(
        "tsume index: build completed: [%s] lines=%d elapsed=%dms",
        filePath,
        index.offsets.length,
        Date.now() - beginTime,
      );
      return index;
    })
    .catch((e) => {
      getAppLogger().error("tsume index: build failed: [%s]: %s", filePath, e);
      throw e;
    })
    .finally(() => {
      if (buildingPromises.get(key) === promise) {
        buildingPromises.delete(key);
      }
    });
  buildingPromises.set(key, promise);
  return promise;
}

/**
 * JS number[] の中間配列を使わずに TypedArray を倍増拡張しながら行頭オフセットを記録するビルダー。
 */
class OffsetBuffer {
  private buf: OffsetArray;
  private len = 0;
  private readonly useUint32: boolean;

  constructor(fileSize: number) {
    this.useUint32 = fileSize <= UINT32_MAX;
    const initialCapacity = Math.max(
      MIN_INITIAL_CAPACITY,
      Math.ceil(fileSize / ESTIMATED_BYTES_PER_LINE) + 16,
    );
    this.buf = this.useUint32
      ? new Uint32Array(initialCapacity)
      : new Float64Array(initialCapacity);
  }

  push(offset: number): void {
    if (this.len === this.buf.length) {
      const nextCapacity = Math.max(MIN_INITIAL_CAPACITY, Math.ceil(this.buf.length * 1.5));
      const next = this.useUint32 ? new Uint32Array(nextCapacity) : new Float64Array(nextCapacity);
      next.set(this.buf);
      this.buf = next;
    }
    this.buf[this.len++] = offset;
  }

  toTypedArray(): OffsetArray {
    return this.buf.slice(0, this.len);
  }
}

/**
 * SFENファイルを1パスで走査し、空行を除く各行の行頭バイトオフセットとファイルサイズを収集する。
 */
async function scanOffsets(
  filePath: string,
  expectedSize: number,
  mtimeMs: number,
): Promise<TsumeIndex> {
  if (expectedSize === 0) {
    return { offsets: new Uint32Array(0), fileSize: 0, mtimeMs };
  }

  const offsets = new OffsetBuffer(expectedSize);
  const stream = createReadStream(filePath, { highWaterMark: READ_CHUNK_SIZE });
  let offset = 0; // 現在処理中チャンクの先頭の絶対バイト位置
  let lineStart = 0; // 次に記録する行頭の絶対バイト位置
  let hasNonWhitespaceInLine = false;
  // 先頭3バイトの UTF-8 BOM (EF BB BF) をチャンク分割耐性付きで検出する。
  const headerBytes: number[] = [];
  let bomChecked = false;

  const processByte = (byte: number, absPos: number) => {
    if (byte === 0x0a) {
      // '\n'
      if (hasNonWhitespaceInLine) {
        offsets.push(lineStart);
      }
      lineStart = absPos + 1;
      hasNonWhitespaceInLine = false;
    } else if (byte !== 0x0d && byte !== 0x20 && byte !== 0x09) {
      hasNonWhitespaceInLine = true;
    }
  };

  await new Promise<void>((resolve, reject) => {
    stream.on("data", (rawChunk: string | Buffer) => {
      const chunk = Buffer.isBuffer(rawChunk) ? rawChunk : Buffer.from(rawChunk);
      let start = 0;

      if (!bomChecked) {
        while (start < chunk.length && headerBytes.length < 3) {
          headerBytes.push(chunk[start++]);
        }
        if (headerBytes.length === 3) {
          bomChecked = true;
          if (headerBytes[0] === 0xef && headerBytes[1] === 0xbb && headerBytes[2] === 0xbf) {
            lineStart = 3;
          } else {
            for (let k = 0; k < headerBytes.length; k++) {
              processByte(headerBytes[k], k);
            }
          }
        }
      }

      for (let i = start; i < chunk.length; i++) {
        processByte(chunk[i], offset + i);
      }
      offset += chunk.length;
    });
    stream.on("end", () => {
      if (!bomChecked && headerBytes.length > 0) {
        for (let k = 0; k < headerBytes.length; k++) {
          processByte(headerBytes[k], k);
        }
      }
      // 最終行が改行で終わらない場合も行内容があれば記録する。
      if (lineStart < offset && hasNonWhitespaceInLine) {
        offsets.push(lineStart);
      }
      resolve();
    });
    stream.on("error", reject);
  });

  // 走査終了時の offset はファイル総バイト数に等しい。
  return { offsets: offsets.toTypedArray(), fileSize: offset, mtimeMs };
}

/**
 * SFENファイルを走査して各行のバイトオフセットを記録し、総行数を返す。
 * 2回目以降はキャッシュを使用する。
 */
export async function buildIndex(filePath: string): Promise<number> {
  return (await loadIndex(filePath)).offsets.length;
}

/**
 * 指定した行番号（1始まり）のSFEN文字列を取得する。
 * インデックス未構築の場合は自動的に構築する。
 * 非整数・範囲外の行番号には空文字列を返す。
 */
export async function getLines(filePath: string, lineNumbers: number[]): Promise<string[]> {
  if (!Array.isArray(lineNumbers)) {
    throw new Error("lineNumbers must be an array");
  }
  if (lineNumbers.length > MAX_TSUME_QUERY_LINES) {
    throw new Error(`Too many lines requested: ${lineNumbers.length} > ${MAX_TSUME_QUERY_LINES}`);
  }
  const { offsets, fileSize } = await loadIndex(filePath);
  const totalLines = offsets.length;
  if (totalLines === 0 || lineNumbers.length === 0) {
    return lineNumbers.map(() => "");
  }

  const fd = await fs.open(filePath, "r");
  let workBuf = Buffer.allocUnsafe(256);
  try {
    const results: string[] = [];
    for (const lineNum of lineNumbers) {
      if (!Number.isInteger(lineNum) || lineNum < 1 || lineNum > totalLines) {
        results.push("");
        continue;
      }
      const startOffset = offsets[lineNum - 1];
      // 次の行頭（最終行はファイル末尾）までを1行分として読み取る。
      const endOffset = lineNum < totalLines ? offsets[lineNum] : fileSize;
      const length = endOffset - startOffset;
      if (length <= 0) {
        results.push("");
        continue;
      }
      if (workBuf.length < length) {
        workBuf = Buffer.allocUnsafe(length);
      }
      const { bytesRead } = await fd.read(workBuf, 0, length, startOffset);
      // 次の行との間に空行が挟まっていた場合も先頭行だけを安全に切り出す。
      let lineEnd = bytesRead;
      for (let i = 0; i < bytesRead; i++) {
        if (workBuf[i] === 0x0a || workBuf[i] === 0x0d) {
          lineEnd = i;
          break;
        }
      }
      const line = workBuf.subarray(0, lineEnd).toString("utf-8").trim();
      results.push(normalizeSfen(line));
    }
    return results;
  } finally {
    await fd.close();
  }
}

/**
 * 1以上 totalLines 以下の行番号から重複なく count 件を一様ランダムに選び、昇順で返す。
 * count が総行数以上の場合は全行の行番号を返す。
 *
 * インデックス構築済みで総行数が既知のため、リザーバーサンプリング（O(総行数)）は不要。
 * 仮想配列 a[i] = i に対する部分Fisher-Yatesシャッフルを疎なMapで表現することで、
 * 総行数に依存せず O(count) で選出する。
 */
function sampleLineNumbers(totalLines: number, count: number): number[] {
  if (!Number.isFinite(count) || count <= 0 || totalLines <= 0) {
    return [];
  }
  const safeCount = Math.min(Math.floor(count), MAX_TSUME_QUERY_LINES, totalLines);
  // 交換が発生した位置だけを記録し、未記録の位置は a[i] = i とみなす。
  const swapped = new Map<number, number>();
  const picked: number[] = [];
  for (let i = 0; i < safeCount; i++) {
    const j = i + Math.floor(Math.random() * (totalLines - i));
    picked.push((swapped.get(j) ?? j) + 1); // 0始まりの添字を行番号（1始まり）へ変換
    swapped.set(j, swapped.get(i) ?? i); // a[j] に a[i] を退避する
  }
  return picked.sort((a, b) => a - b); // ファイルシーク効率化のため昇順
}

/**
 * count 件をランダムに取得する。
 * ファイルシーク効率化のため、行番号の昇順で読み取って返す。
 */
export async function getRandomLines(
  filePath: string,
  count: number,
): Promise<TsumeRandomLinesResult> {
  if (!Number.isFinite(count) || count < 0 || count > MAX_TSUME_QUERY_LINES) {
    throw new Error(`Invalid random line count: ${count}`);
  }
  const { offsets } = await loadIndex(filePath);
  const lineNumbers = sampleLineNumbers(offsets.length, count);
  const sfens = await getLines(filePath, lineNumbers);
  return { sfens, lineNumbers };
}

/**
 * キャッシュをクリアする（テスト用・ディレクトリ変更時・メモリ解放用）。
 */
export function clearIndexCache(): void {
  cacheGeneration++;
  indexCache.clear();
  buildingPromises.clear();
}

/**
 * 指定ファイルのインデックスが既にキャッシュされているか確認する。
 */
export function isIndexCached(filePath: string): boolean {
  return indexCache.has(normalizeCacheKey(filePath));
}
