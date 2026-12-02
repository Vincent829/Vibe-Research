/**
 * Sequoia-X（scan 技能）的扫描候选。
 *
 * 数据源：`<工作区>/sequoia-x/output/scan_YYYYMMDD.csv`（utf-8-sig）。
 * 只读，不触发扫描；扫描由每日流水线或用户手动跑。
 */
import fs from "node:fs";
import path from "node:path";

export interface ScanCandidate {
  code: string;
  name: string;
  pool: string;
  hits: number;
  vol_break: boolean;
  flag_break: boolean;
  rps_break: boolean;
  multi_rps: boolean;
  close: number | null;
  chg_pct: number | null;
  vol_ratio: number | null;
  dist_120h: number | null;
  data_date: string;
}

export interface ScanCandidatesResult {
  date: string;
  source: string;
  rows: ScanCandidate[];
}

function scanDir(repoRoot: string): string {
  return process.env.VRA_SCAN_DIR || path.resolve(repoRoot, "..", "sequoia-x", "output");
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function num(v: string | undefined): number | null {
  const x = Number(String(v ?? "").replace(/%/g, "").trim());
  return Number.isFinite(x) ? x : null;
}

const hit = (v: string | undefined): boolean => String(v ?? "").trim() === "✓";

export function readScanCandidates(repoRoot: string, date?: string): ScanCandidatesResult | null {
  const dir = scanDir(repoRoot);
  let file: string | null = null;
  try {
    const names = fs.readdirSync(dir).filter((n) => /^scan_\d{8}\.csv$/.test(n)).sort();
    if (date) {
      const d = date.replace(/-/g, "");
      if (!/^\d{8}$/.test(d)) return null;
      const wanted = `scan_${d}.csv`;
      if (names.includes(wanted)) file = path.join(dir, wanted);
    } else if (names.length) {
      file = path.join(dir, names[names.length - 1]);
    }
  } catch {
    return null;
  }
  if (!file) return null;

  try {
    const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return null;
    const rows: ScanCandidate[] = [];
    for (const line of lines.slice(1)) {
      const c = parseCsvLine(line);
      if (!c[0]) continue;
      rows.push({
        code: c[0].trim(),
        name: (c[1] ?? "").trim(),
        pool: (c[2] ?? "").trim(),
        hits: num(c[3]) ?? 0,
        vol_break: hit(c[4]),
        flag_break: hit(c[5]),
        rps_break: hit(c[6]),
        multi_rps: hit(c[7]),
        close: num(c[8]),
        chg_pct: num(c[9]),
        vol_ratio: num(c[10]),
        dist_120h: num(c[11]),
        data_date: (c[12] ?? "").trim(),
      });
    }
    rows.sort((a, b) => b.hits - a.hits || a.code.localeCompare(b.code));
    const dateFromName = path.basename(file).replace(/^scan_|\.csv$/g, "");
    return {
      date: rows[0]?.data_date || `${dateFromName.slice(0, 4)}-${dateFromName.slice(4, 6)}-${dateFromName.slice(6, 8)}`,
      source: path.basename(file),
      rows,
    };
  } catch {
    return null;
  }
}
