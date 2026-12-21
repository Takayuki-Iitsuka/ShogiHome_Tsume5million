// 詰将棋データベースの共通定義（手数・ファイル名規約・SFEN正規化）。
// renderer と background の両方から参照される。

import { flippedSFEN } from "@/common/helpers/sfen.js";

/** 対応する詰将棋の手数一覧 */
export const tsumeMateCounts = [3, 5, 7, 9, 11] as const;

/** 対応する詰将棋の手数 */
export type TsumeMateCount = (typeof tsumeMateCounts)[number];

/** 詰将棋データファイルの拡張子 */
export const tsumeFileExtension = ".sfen";

/** 詰将棋ランダム取得結果 */
export type TsumeRandomLinesResult = {
  sfens: string[];
  lineNumbers: number[];
};

/** 1回の取得要求で許可する最大行数 */
export const MAX_TSUME_QUERY_LINES = 1000;

/**
 * 手数に対応する詰将棋データファイル名を返す。（例: mate3.sfen）
 */
export function tsumeFileName(mate: TsumeMateCount): string {
  return `mate${mate}${tsumeFileExtension}`;
}

/** 許可された詰将棋データファイル名の一覧 */
export const allowedTsumeFileNames: ReadonlySet<string> = new Set(
  tsumeMateCounts.map((mate) => tsumeFileName(mate).toLowerCase()),
);

/**
 * 後手番（w）SFENを先手番（b）SFENに正規化する。
 * 盤面を180度回転・駒色反転し、持ち駒も USI SFEN 仕様の正規順序
 * （先手の大文字が先・後手の小文字が後）で「攻め方先手」の形に統一する。
 * 先手番の場合は空白のみ正規化して返す。
 */
export function normalizeSfen(sfen: string): string {
  const trimmed = sfen.trim();
  if (!trimmed) {
    return "";
  }
  const parts = trimmed.split(/\s+/);
  // 盤面・手番・持ち駒の3フィールド未満、または先手番（b）ならそのまま返す。
  if (parts.length < 3 || parts[1] !== "w") {
    return parts.join(" ");
  }
  const [board, turn, hands, ...rest] = parts;
  const flippedCore = flippedSFEN(`${board} ${turn} ${hands}`);
  return rest.length > 0 ? `${flippedCore} ${rest.join(" ")}` : flippedCore;
}
