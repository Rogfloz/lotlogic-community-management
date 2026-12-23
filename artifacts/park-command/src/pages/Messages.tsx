import { useState, useEffect, useRef, useCallback } from "react";
import { useListMessages, useSendMessage, getListMessagesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Button } from "../components/Layout";
import { Send, MessageSquare, Users } from "lucide-react";
import { useAuth } from "../lib/useAuth";

const BASE = import.meta.env.BASE_URL ?? "/";
const api = (path: string) => `${BASE}api${path}`;

type StaffMessage = {
  id: number;
  fromUserId: number;
  fromName: string;
  body: string;
  createdAt: string;
};

function useStaffMessages() {
  const [messages, setMessages] = useState<StaffMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch(api("/staff-messages"), { credentials: "include" });
      if (res.ok) setMessages(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch_();
    const interval = setInterval(fetch_, 5000);
    return () => clearInterval(interval);
  }, [fetch_]);

  const send = useCallback(async (body: string) => {
    const res = await fetch(api("/staff-messages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ body }),
    });
    if (res.ok) {
      const msg: StaffMessage = await res.json();
      setMessages(prev => [...prev, msg]);
    }
  }, []);

  return { messages, loading, send };
}

function initials(name: string) {
  return name.split(" ").map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

const AVATAR_COLORS: Record<string, string> = {
  Ali:   "bg-violet-100 text-violet-700",
  Katie: "bg-pink-100 text-pink-700",
  Troy:  "bg-sky-100 text-sky-700",
  Jeff:  "bg-amber-100 text-amber-700",
  Scott: "bg-emerald-100 text-emerald-700",
  Admin: "bg-primary/10 text-primary",
};

function avatarColor(name: string) {
  const first = name.split(" ")[0];
  return AVATAR_COLORS[first] ?? "bg-muted text-muted-foreground";
}

export default function Messages() {
  const [tab, setTab] = useState<"resident" | "team">("resident");
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: resMsgs, isLoading: resMsgsLoading } = useListMessages();
  const sendResMutation = useSendMessage({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListMessagesQueryKey() }) }
  });

  const { messages: teamMessages, loading: teamLoading, send: sendTeam } = useStaffMessages();
  const [teamBody, setTeamBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tab === "team") bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [teamMessages, tab]);

  const handleResidentSend = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    sendResMutation.mutate({
      data: {
        siteId: Number(fd.get("siteId")),
        subject: fd.get("subject") as string,
        body: fd.get("body") as string,
        direction: "staff_to_resident",
      }
    });
    e.currentTarget.reset();
  };

  const handleTeamSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamBody.trim()) return;
    setSending(true);
    await sendTeam(teamBody.trim());
    setTeamBody("");
    setSending(false);
  };

  return (
    <>
      <PageHeader title="Messages" description="Resident comms and internal team chat." />

      <div className="flex gap-1 mb-6 bg-muted/40 p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab("resident")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === "resident" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <MessageSquare className="w-4 h-4" /> Resident Comms
        </button>
        <button
          onClick={() => setTab("team")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === "team" ? "bg-white shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Users className="w-4 h-4" /> Team Chat
        </button>
      </div>

      {tab === "resident" && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {resMsgsLoading && <div>Loading…</div>}
            {resMsgs?.map(msg => (
              <Card key={msg.id} className="p-6">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold font-display">
                      {msg.siteNumber}
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground">{msg.subject}</h4>
                      <p className="text-xs text-muted-foreground">{new Date(msg.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-md ${msg.direction === "staff_to_resident" ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"}`}>
                    {msg.direction === "staff_to_resident" ? "Outbound" : "Inbound"}
                  </span>
                </div>
                <p className="text-sm text-foreground bg-muted/30 p-4 rounded-xl">{msg.body}</p>
              </Card>
            ))}
          </div>

          <div>
            <Card className="p-6">
              <h3 className="text-lg font-display font-semibold mb-4">Send Message</h3>
              <form onSubmit={handleResidentSend} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Site ID</label>
                  <input name="siteId" type="number" required className="w-full p-2.5 border rounded-xl bg-background" placeholder="e.g. 66" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Subject</label>
                  <input name="subject" required className="w-full p-2.5 border rounded-xl bg-background" placeholder="Notice" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Message</label>
                  <textarea name="body" required rows={4} className="w-full p-2.5 border rounded-xl bg-background resize-none" placeholder="Type message…" />
                </div>
                <Button type="submit" className="w-full" disabled={sendResMutation.isPending}>
                  <Send className="w-4 h-4 mr-2" /> Send Message
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {tab === "team" && (
        <Card className="flex flex-col" style={{ height: "calc(100vh - 260px)", minHeight: 420 }}>
          <div className="px-5 py-3 border-b flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Staff Team Chat — Ali · Katie · Troy · Jeff · Scott</span>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {teamLoading && <div className="text-sm text-muted-foreground">Loading…</div>}
            {!teamLoading && teamMessages.length === 0 && (
              <div className="text-center text-muted-foreground text-sm py-12">No messages yet. Say hello! 👋</div>
            )}
            {teamMessages.map(msg => {
              const isMe = msg.fromUserId === user?.id;
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                  {!isMe && (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarColor(msg.fromName)}`}>
                      {initials(msg.fromName)}
                    </div>
                  )}
                  <div className={`max-w-[70%] ${isMe ? "items-end" : "items-start"} flex flex-col gap-0.5`}>
                    {!isMe && (
                      <span className="text-xs text-muted-foreground px-1">{msg.fromName}</span>
                    )}
                    <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm"}`}>
                      {msg.body}
                    </div>
                    <span className="text-[10px] text-muted-foreground px-1">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleTeamSend} className="px-4 py-3 border-t flex gap-2 items-end">
            <textarea
              value={teamBody}
              onChange={e => setTeamBody(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleTeamSend(e as any); } }}
              rows={1}
              placeholder="Message the team… (Enter to send)"
              className="flex-1 resize-none p-2.5 border rounded-xl bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 max-h-28 overflow-y-auto"
              style={{ fieldSizing: "content" } as any}
            />
            <Button type="submit" disabled={sending || !teamBody.trim()} className="shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </Card>
      )}
    </>
  );
}
