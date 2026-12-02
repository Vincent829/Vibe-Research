/** Sequoia-X（scan 技能）扫描候选：字段与 `output/scan_YYYYMMDD.csv` 对齐。 */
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
