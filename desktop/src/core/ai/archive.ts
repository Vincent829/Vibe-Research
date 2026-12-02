/**
 * 「问 Agent」对话的服务端留档接口。
 *
 * Core 只认识这组形状；真正的存储与 API 由垂类注入（见 FinanceAiDock）。
 * 这样 Core 不 import 任何后端代码，换垂类也不会带走一套存储逻辑。
 */
export interface AiArchiveMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiArchiveSummary {
  key: string;
  title: string;
  count: number;
  updatedAt: string;
}

export interface AiArchiveThread extends AiArchiveSummary {
  messages: AiArchiveMessage[];
}

export interface AiArchiveTurnInput {
  key: string;
  title: string;
  turn: {
    id: string;
    messages: AiArchiveMessage[];
  };
}

export interface AiArchive {
  saveTurn: (input: AiArchiveTurnInput) => Promise<unknown>;
  list: () => Promise<AiArchiveSummary[]>;
  load: (key: string) => Promise<AiArchiveThread | null>;
}
