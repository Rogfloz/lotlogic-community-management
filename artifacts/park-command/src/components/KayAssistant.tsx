import { useState, useRef, useEffect, useCallback } from "react";
import { useAuth } from "../lib/useAuth";
import { Bot, Send, X, Minimize2, ChevronDown, Sparkles, Loader2, AlertCircle } from "lucide-react";

const BASE = import.meta.env.BASE_URL ?? "/";
const apiUrl = (path: string) => `${BASE}api${path}`;

type MessageRole = "user" | "model";
type Message = { role: MessageRole; parts: { text: string }[]; actions?: string[] };

const SUGGESTIONS = [
  "Look up resident at Site 42",
  "Show me all open work orders",
  "List recent violations",
  "Send a message to a tenant",
  "Create a work order for plumbing issue",
  "Check overdue payments",
];

export default function KayAssistant() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, []);

  useEffect(() => { if (open) scrollToBottom(); }, [messages, open]);
  useEffect(() => { if (open && !minimized) inputRef.current?.focus(); }, [open, minimized]);

  // Only visible to admin/staff — checked AFTER all hooks
  if (user?.role === "resident" || !user) return null;

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    setError("");
    const userMsg: Message = { role: "user", parts: [{ text: text.trim() }] };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(apiUrl("/ai/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ messages: nextMessages }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? `Server error ${res.status}`);
      }

      const data = await res.json();
      const modelMsg: Message = {
        role: "model",
        parts: [{ text: data.reply }],
        actions: data.actions,
      };
      setMessages(prev => [...prev, modelMsg]);
    } catch (err: any) {
      setError(err.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
  };

  const clearChat = () => { setMessages([]); setError(""); };

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          onClick={() => { setOpen(true); setMinimized(false); }}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-primary rounded-full shadow-2xl shadow-primary/40 flex items-center justify-center hover:scale-110 transition-transform group"
          title="Chat with Able"
        >
          <Bot className="w-6 h-6 text-primary-foreground" />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-background animate-pulse" />
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div className={`fixed right-6 z-50 w-[380px] bg-card border border-border rounded-2xl shadow-2xl flex flex-col transition-all duration-300 ${minimized ? "bottom-6 h-14" : "bottom-6 h-[580px] max-h-[80vh]"}`}>
          
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-primary rounded-t-2xl shrink-0">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-white text-sm leading-tight">Able</div>
              <div className="text-[11px] text-white/70">AI Park Assistant for Edgewood &amp; Kris Kay</div>
            </div>
            <div className="flex gap-1">
              {messages.length > 0 && (
                <button onClick={clearChat} title="Clear chat"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white text-xs transition-colors">
                  New chat
                </button>
              )}
              <button onClick={() => setMinimized(m => !m)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white">
                {minimized ? <ChevronDown className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-white/70 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 min-h-0">
                
                {/* Welcome */}
                {messages.length === 0 && (
                  <div className="space-y-4">
                    <div className="flex gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-primary" />
                      </div>
                      <div className="bg-muted/60 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[85%]">
                        <p className="text-sm">
                          Hi, I'm <span className="font-semibold text-primary">Able</span> — your LotLogic park assistant. I have full access to both parks and can help you look up residents, manage work orders, issue violations, send messages, and more.
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5">What can I help you with today?</p>
                      </div>
                    </div>

                    {/* Suggestions */}
                    <div className="grid grid-cols-2 gap-2">
                      {SUGGESTIONS.map(s => (
                        <button key={s} onClick={() => sendMessage(s)}
                          className="text-left text-xs px-3 py-2 rounded-xl border border-border bg-muted/40 hover:border-primary/40 hover:bg-primary/5 hover:text-primary transition-colors leading-tight">
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message history */}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    {msg.role === "model" && (
                      <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-primary" />
                      </div>
                    )}
                    <div className={`max-w-[85%] space-y-1 ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col`}>
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="text-[10px] text-muted-foreground/70 px-1 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" />
                          {msg.actions.length} action{msg.actions.length > 1 ? "s" : ""} taken
                        </div>
                      )}
                      <div className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed
                        ${msg.role === "user"
                          ? "bg-primary text-primary-foreground rounded-tr-sm"
                          : "bg-muted/60 text-foreground rounded-tl-sm border border-border/40"
                        }`}>
                        {msg.parts.map(p => p.text).join("\n")}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Loading */}
                {loading && (
                  <div className="flex gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                    <div className="bg-muted/60 border border-border/40 rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Able is thinking…</span>
                    </div>
                  </div>
                )}

                {/* Error */}
                {error && (
                  <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl px-3 py-2.5 text-sm text-red-700 dark:text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="px-4 pb-4 pt-2 border-t border-border shrink-0">
                <div className="flex gap-2 items-center">
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask Able anything…"
                    disabled={loading}
                    className="flex-1 px-4 py-2.5 border border-border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 transition-all"
                  />
                  <button
                    onClick={() => sendMessage(input)}
                    disabled={!input.trim() || loading}
                    className="p-2.5 bg-primary text-primary-foreground rounded-xl disabled:opacity-40 hover:bg-primary/90 transition-colors shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[10px] text-muted-foreground text-center mt-2">
                  Able can read and write park data. Always review actions taken.
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
