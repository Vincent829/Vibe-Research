/**
 * 「每日复盘」里「本地技能」那一块的数据形状。
 * 来源：`每日汇总/daily_<YYYYMMDD>.json`（由 tools/merge_daily.py 生成）。
 */
export interface BriefIndex {
  close: number | null;
  vs_ma50: number | null;
  vs_ma200: number | null;
}

export interface BriefBreadth {
  up_pct: number | null;
  up_n: number | null;
  up_total: number | null;
  net_high: number | null;
  ma20: number | null;
  ma50: number | null;
  ma200: number | null;
  bins1: number | null;
  bins5: number | null;
  bins20: number | null;
}

export interface BriefStrong {
  industry: string;
  rs_1w: number | null;
  rs_1m: number | null;
  thrust: number | null;
  ret_1w: number | null;
  ret_1m: number | null;
  ret_1d: number | null;
  off_high: number | null;
  breadth: number | null;
  members: number | null;
}

export interface BriefIndustryBreadthRow {
  industry: string;
  /** 近 20 个交易日逐日值（与 dates 对齐），缺失为 null */
  values: (number | null)[];
  avg5: number | null;
  last: number | null;
  members: number | null;
}

export interface BriefIndustryBreadth {
  dates: string[];
  rows: BriefIndustryBreadthRow[];
}

export interface BriefBreadthDay {
  date: string;
  up_pct: number | null;
  nh: number | null;
  nl: number | null;
  net_high: number | null;
  ma20: number | null;
  ma50: number | null;
  ma200: number | null;
  index: number | null;
}

export interface BriefIndustry {
  rank: number;
  industry: string;
  rs_1w: number | null;
  rs_1m: number | null;
  thrust: number | null;
  ret_1w: number | null;
  ret_1m: number | null;
  ret_1d: number | null;
  breadth: number | null;
}

export interface BriefPick {
  rank: number | null;
  code: string;
  name: string;
  industry: string;
  close: number | null;
  vol_ratio: number | null;
  atr_dist: number | null;
  ret_5d: number | null;
  ret_10d: number | null;
  ret_20d: number | null;
}

export interface BriefWatch {
  code: string;
  name: string;
  industry: string;
  dist_to_pivot: number | null;
  pivot: number | null;
  entry: number | null;
  stop: number | null;
  target: number | null;
  rr: number | null;
  total: number | null;
  gates: string | null;
}

export interface BriefRank {
  rank: number;
  code: string;
  name: string;
  total: number | null;
  rs: number | null;
  dist_from_high: number | null;
  gates: string | null;
  industry: string;
}

export interface MarketBrief {
  date: string;
  generated_at?: string;
  source?: string;
  index: BriefIndex;
  breadth: BriefBreadth;
  verdict: string;
  breadth_history?: BriefBreadthDay[];
  industry_breadth?: BriefIndustryBreadth;
  strong: BriefStrong[];
  industries_top: BriefIndustry[];
  picks: BriefPick[];
  watchlist: BriefWatch[];
  rank: BriefRank[];
}
