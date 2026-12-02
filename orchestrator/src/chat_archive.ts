/**
 * 网页对话的服务端留档。
 *
 * 为什么需要：浏览器 localStorage 按 origin 隔离，换端口 / 换浏览器 / 换地址
 * 历史就看不到了；用户只想要“翻得到自己聊过什么”，不应该被地址绑住。
 *
 * 存法：`<数据根>/chat-web/<sha1(key)>.json`，一份对话一个文件：
 *   { key, title, messages: [{role, content}], turnIds: [], updatedAt }
 * 前端每完成一轮就 POST 一次；同一个 turnId 重复提交会被跳过（幂等）。
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export interface ChatArchiveMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatArchiveTurnInput {
  id: string;
  messages: ChatArchiveMessage[];
}

export interface ChatArchiveSummary {
  key: string;
  title: string;
  count: number;
  updatedAt: string;
}

export interface ChatArchiveThread extends ChatArchiveSummary {
  messages: ChatArchiveMessage[];
}

interface StoredThread {
  key: string;
  title: string;
  messages: ChatArchiveMessage[];
  turnIds: string[];
  updatedAt: string;
}

const MAX_KEY = 200;
const MAX_TITLE = 120;
const MAX_TURN_ID = 100;
const MAX_CONTENT = 200_000;
const MAX_TURNS_KEPT = 1000;
const MAX_MESSAGES_KEPT = 2000;

function dir(ctx: { dataRoot: string }): string {
  return path.join(ctx.dataRoot, "chat-web");
}

function fileFor(ctx: { dataRoot: string }, key: string): string {
  const hash = crypto.createHash("sha1").update(key).digest("hex").slice(0, 24);
  return path.join(dir(ctx), `${hash}.json`);
}

function cleanText(v: unknown, max: number, required = false): string {
  const s = String(v ?? "").replace(/\r\n?/g, "\n").trim();
  if (required && !s) throw new Error("empty");
  if (s.length > max) throw new Error("too_long");
  return s;
}

function parseThread(raw: unknown): StoredThread | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.key !== "string" || typeof o.title !== "string" || !Array.isArray(o.messages)) return null;
  const messages: ChatArchiveMessage[] = [];
  for (const m of o.messages) {
    if (!m || typeof m !== "object") continue;
    const r = (m as { role?: unknown }).role;
    const c = (m as { content?: unknown }).content;
    if ((r === "user" || r === "assistant") && typeof c === "string") messages.push({ role: r, content: c });
  }
  return {
    key: o.key,
    title: o.title,
    messages,
    turnIds: Array.isArray(o.turnIds) ? o.turnIds.filter((x): x is string => typeof x === "string") : [],
    updatedAt: typeof o.updatedAt === "string" ? o.updatedAt : new Date(0).toISOString(),
  };
}

function readThread(ctx: { dataRoot: string }, key: string): StoredThread | null {
  try {
    return parseThread(JSON.parse(fs.readFileSync(fileFor(ctx, key), "utf8")));
  } catch {
    return null;
  }
}

function summary(t: StoredThread): ChatArchiveSummary {
  return { key: t.key, title: t.title, count: t.messages.length, updatedAt: t.updatedAt };
}

export function listChatArchive(ctx: { dataRoot: string }): ChatArchiveSummary[] {
  const out: ChatArchiveSummary[] = [];
  try {
    for (const name of fs.readdirSync(dir(ctx))) {
      if (!name.endsWith(".json")) continue;
      try {
        const t = parseThread(JSON.parse(fs.readFileSync(path.join(dir(ctx), name), "utf8")));
        if (t && t.messages.length) out.push(summary(t));
      } catch {
        // 坏文件跳过，不影响其它对话
      }
    }
  } catch {
    return out;
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getChatArchive(ctx: { dataRoot: string }, key: string): ChatArchiveThread | null {
  const t = readThread(ctx, key);
  return t ? { ...summary(t), messages: t.messages } : null;
}

export function archiveChatTurn(ctx: { dataRoot: string }, body: unknown): ChatArchiveSummary {
  const o = (body ?? {}) as Record<string, unknown>;
  const key = cleanText(o.key, MAX_KEY, true);
  const title = cleanText(o.title, MAX_TITLE);
  const turn = (o.turn ?? {}) as Record<string, unknown>;
  const turnId = cleanText(turn.id, MAX_TURN_ID, true);
  if (!Array.isArray(turn.messages) || !turn.messages.length || turn.messages.length > 20) throw new Error("bad_messages");

  const messages: ChatArchiveMessage[] = turn.messages.map((m) => {
    const r = (m as { role?: unknown })?.role;
    if (r !== "user" && r !== "assistant") throw new Error("bad_role");
    return { role: r, content: cleanText((m as { content?: unknown })?.content, MAX_CONTENT, true) };
  });

  const existing = readThread(ctx, key) ?? { key, title: "", messages: [], turnIds: [], updatedAt: new Date(0).toISOString() };
  if (existing.turnIds.includes(turnId)) return summary(existing);

  const firstUser = messages.find((m) => m.role === "user" && m.content.trim());
  const nextTitle = existing.title || title || firstUser?.content.replace(/\s+/g, " ").trim().slice(0, 48) || "（空对话）";
  const next: StoredThread = {
    key,
    title: nextTitle,
    messages: [...existing.messages, ...messages].slice(-MAX_MESSAGES_KEPT),
    turnIds: [...existing.turnIds, turnId].slice(-MAX_TURNS_KEPT),
    updatedAt: new Date().toISOString(),
  };

  fs.mkdirSync(dir(ctx), { recursive: true });
  const tmp = `${fileFor(ctx, key)}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next), "utf8");
  fs.renameSync(tmp, fileFor(ctx, key));
  return summary(next);
}
