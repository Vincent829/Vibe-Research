/**
 * 本地每日汇总（breadth / industryRS / CANSLIM）的机读快照。
 *
 * 数据源：`<工作区>/每日汇总/daily_<YYYYMMDD>.json`，由 `D:\AI工作区\tools\merge_daily.py`
 * 在每天流水线末尾写入。默认从仓库的上一级目录找；换位置用 VRA_MARKET_BRIEF_DIR。
 */
import fs from "node:fs";
import path from "node:path";

export interface MarketBriefFile {
  date: string;
  generated_at?: string;
  source: string;
  [key: string]: unknown;
}

function briefDir(repoRoot: string): string {
  return process.env.VRA_MARKET_BRIEF_DIR || path.resolve(repoRoot, "..", "每日汇总");
}

export function marketBrief(repoRoot: string, date?: string): MarketBriefFile | null {
  const dir = briefDir(repoRoot);
  let file: string | null = null;
  try {
    if (date) {
      const d = date.replace(/-/g, "");
      if (!/^\d{8}$/.test(d)) return null;
      const f = path.join(dir, `daily_${d}.json`);
      if (fs.existsSync(f)) file = f;
    } else {
      const names = fs.readdirSync(dir)
        .filter((n) => /^daily_\d{8}\.json$/.test(n))
        .sort();
      if (names.length) file = path.join(dir, names[names.length - 1]);
    }
  } catch {
    return null;
  }
  if (!file) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object" || typeof parsed.date !== "string") return null;
    return { ...parsed, source: path.basename(file) } as MarketBriefFile;
  } catch {
    return null;
  }
}
