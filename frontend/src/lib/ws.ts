import { getToken } from "./api";
import type { BallEvent, ChatMessage, MatchSnapshot } from "./types";

export interface WsHandlers {
  onSnapshot?: (snap: MatchSnapshot) => void;
  onBall?: (ball: BallEvent, sequence: number) => void;
  onState?: (data: { status?: string; target?: number; summary?: string; resultText?: string }) => void;
  onChat?: (message: ChatMessage) => void;
  onAi?: (data: { kind: string; text: string; source: string; sequence?: number }) => void;
  onError?: (message: string) => void;
  onStatus?: (connected: boolean) => void;
}

interface WireMessage {
  type: string;
  seq?: number;
  data: any;
}

/**
 * Match WebSocket client (browser-native WebSocket) with auto-reconnect.
 *
 * Connects to /ws?matchId=<id>&since=<lastSeq>. The server replays every missed
 * ball after `since` and then streams live events — the race-free handoff is
 * handled server-side, so the client only needs to dedup by sequence.
 */
export class MatchSocket {
  private ws: WebSocket | null = null;
  private lastSequence = 0;
  private closed = false;
  private reconnectTimer: number | null = null;
  private seenSequences = new Set<number>();

  constructor(
    private matchId: string,
    private handlers: WsHandlers,
  ) {}

  connect() {
    this.closed = false;
    const token = getToken();
    const params = new URLSearchParams({ matchId: this.matchId, since: String(this.lastSequence) });
    if (token) params.set("token", token);
    // Production: set VITE_WS_URL=wss://api.example.com/ws.
    // Local dev: unset → same-origin /ws via Vite proxy.
    const wsBase = import.meta.env.VITE_WS_URL;
    const url = wsBase
      ? `${wsBase}?${params.toString()}`
      : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?${params.toString()}`;

    this.ws = new WebSocket(url);
    this.ws.onopen = () => {
      this.handlers.onStatus?.(true);
    };
    this.ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data) as WireMessage;
        this.handle(msg);
      } catch {
        /* ignore malformed */
      }
    };
    this.ws.onclose = () => {
      this.handlers.onStatus?.(false);
      if (!this.closed) {
        this.reconnectTimer = window.setTimeout(() => this.connect(), 2000);
      }
    };
    this.ws.onerror = () => this.ws?.close();
  }

  private handle(msg: WireMessage) {
    switch (msg.type) {
      case "snapshot":
        this.handlers.onSnapshot?.(msg.data as MatchSnapshot);
        this.lastSequence = Math.max(this.lastSequence, msg.data.latestSequence ?? 0);
        break;
      case "ball": {
        const sequence = (msg.seq ?? msg.data?.sequence) as number;
        if (!sequence || this.seenSequences.has(sequence)) break;
        this.seenSequences.add(sequence);
        this.lastSequence = Math.max(this.lastSequence, sequence);
        this.handlers.onBall?.(msg.data.ball as BallEvent, sequence);
        break;
      }
      case "state":
        this.handlers.onState?.(msg.data);
        break;
      case "chat":
        this.handlers.onChat?.(msg.data as ChatMessage);
        break;
      case "ai":
        this.handlers.onAi?.(msg.data);
        break;
      case "error":
        this.handlers.onError?.(msg.data?.message ?? "WebSocket error");
        break;
      case "pong":
        break;
    }
  }

  close() {
    this.closed = true;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
  }
}
