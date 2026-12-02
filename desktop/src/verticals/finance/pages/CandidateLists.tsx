/**
 * 我的股票 · 候选：CANSLIM（每日名单）+ Sequoia-X scan（盘后扫描）。
 * 两边的数据都只在本机生成；这里只做展示，不是买入建议。
 */
import { useEffect, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassCard } from "@/components/ui/GlassCard";
import { backend } from "@/lib/backend";
import type { MarketBrief } from "@/lib/marketBrief";
import type { ScanCandidatesResult } from "@/lib/scanCandidates";
import { cn } from "@/lib/utils";

const pctColor = (v: number | null | undefined) =>
  v == null ? "text-muted-foreground" : v > 0 ? "text-danger" : v < 0 ? "text-success" : "text-muted-foreground";
const pct = (v: number | null | undefined, digits = 2) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(digits)}%`);
const num = (v: number | null | undefined, digits = 2) => (v == null ? "—" : v.toLocaleString("zh-CN", { maximumFractionDigits: digits }));
const NUM = "whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums";

function Card({ title, hint, children }: { title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <GlassCard className="mb-4 overflow-hidden p-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border/60 px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      {children}
    </GlassCard>
  );
}

export function CandidateLists({ tabs }: { tabs?: ReactNode } = {}) {
  const [brief, setBrief] = useState<MarketBrief | null>(null);
  const [briefErr, setBriefErr] = useState<string | null>(null);
  const [scan, setScan] = useState<ScanCandidatesResult | null>(null);
  const [scanErr, setScanErr] = useState<string | null>(null);

  useEffect(() => {
    let off = false;
    backend.marketBrief()
      .then((x) => { if (!off) setBrief(x); })
      .catch((e) => { if (!off) setBriefErr(e instanceof Error ? e.message : "CANSLIM 候选读取失败"); });
    backend.scanCandidates()
      .then((x) => { if (!off) setScan(x); })
      .catch((e) => { if (!off) setScanErr(e instanceof Error ? e.message : "scan 候选读取失败"); });
    return () => { off = true; };
  }, []);

  const watch = brief?.watchlist ?? [];
  const scanRows = scan?.rows ?? [];

  return (
    <div>
      <PageHeader title="候选标的" subtitle="CANSLIM 每日名单与 Sequoia-X 盘后扫描；只是候选，不是买入建议。" />
      {tabs}

      <Card title="CANSLIM 候选" hint={brief ? `${brief.date} · 七条形态门槛全过、按距枢轴由近到远` : "收盘后 19:00 的流水线生成"}>
        {watch.length === 0 ? (
          <p role="status" className="px-4 py-6 text-sm text-muted-foreground">
            {briefErr ?? "今天没有 CANSLIM 候选（或流水线还没跑）。"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">#</th>
                  <th className="px-2 py-2 text-left font-medium">代码</th>
                  <th className="px-2 py-2 text-left font-medium">名称</th>
                  <th className="px-2 py-2 text-right font-medium">距枢轴</th>
                  <th className="px-2 py-2 text-right font-medium">枢轴</th>
                  <th className="px-2 py-2 text-right font-medium">止损</th>
                  <th className="px-2 py-2 text-right font-medium">靶位</th>
                  <th className="px-2 py-2 text-right font-medium">R:R</th>
                  <th className="px-2 py-2 text-right font-medium">总分</th>
                  <th className="px-2 py-2 text-right font-medium">门槛</th>
                </tr>
              </thead>
              <tbody>
                {watch.map((x, i) => (
                  <tr key={x.code} className="border-t border-border/40">
                    <td className="px-3 py-1.5 text-muted-foreground">{i + 1}</td>
                    <td className="px-2 py-1.5 font-mono tabular-nums">{x.code}</td>
                    <td className="px-2 py-1.5">{x.name}</td>
                    <td className={NUM}>{pct(x.dist_to_pivot)}</td>
                    <td className={NUM}>{num(x.pivot)}</td>
                    <td className={NUM}>{num(x.stop)}</td>
                    <td className={NUM}>{num(x.target)}</td>
                    <td className={NUM}>{x.rr == null ? "—" : x.rr.toFixed(2)}</td>
                    <td className={NUM}>{x.total == null ? "—" : x.total.toFixed(1)}</td>
                    <td className={NUM}>{x.gates ? `${x.gates}/7` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="scan 候选（Sequoia-X）" hint={scan ? `${scan.date} · ${scan.rows.length} 只 · ${scan.source}` : "盘后扫描生成"}>
        {scanRows.length === 0 ? (
          <p role="status" className="px-4 py-6 text-sm text-muted-foreground">
            {scanErr ?? "还没有 scan 结果；Sequoia-X 跑完后可用。"}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-xs">
              <thead className="bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">#</th>
                  <th className="px-2 py-2 text-left font-medium">代码</th>
                  <th className="px-2 py-2 text-left font-medium">名称</th>
                  <th className="px-2 py-2 text-left font-medium">池</th>
                  <th className="px-2 py-2 text-left font-medium">命中策略</th>
                  <th className="px-2 py-2 text-right font-medium">收盘</th>
                  <th className="px-2 py-2 text-right font-medium">涨跌</th>
                  <th className="px-2 py-2 text-right font-medium">量比20</th>
                  <th className="px-2 py-2 text-right font-medium">距120日高</th>
                </tr>
              </thead>
              <tbody>
                {scanRows.map((x, i) => {
                  const labels = [
                    x.vol_break ? "均量线突破" : "",
                    x.flag_break ? "高紧旗形突破" : "",
                    x.rps_break ? "RPS动量突破" : "",
                    x.multi_rps ? "多周期RPS信号" : "",
                  ].filter(Boolean).join(" / ") || "—";
                  return (
                    <tr key={x.code} className="border-t border-border/40">
                      <td className="px-3 py-1.5 text-muted-foreground">{i + 1}</td>
                      <td className="px-2 py-1.5 font-mono tabular-nums">{x.code}</td>
                      <td className="px-2 py-1.5">{x.name}</td>
                      <td className="px-2 py-1.5">{x.pool || "—"}</td>
                      <td className="px-2 py-1.5 text-muted-foreground">{labels}</td>
                      <td className={NUM}>{num(x.close)}</td>
                      <td className={cn(NUM, pctColor(x.chg_pct))}>{pct(x.chg_pct)}</td>
                      <td className={NUM}>{x.vol_ratio == null ? "—" : x.vol_ratio.toFixed(2)}</td>
                      <td className={cn(NUM, pctColor(x.dist_120h))}>{pct(x.dist_120h, 1)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
