import { useListAnnouncements, useCreateAnnouncement, getListAnnouncementsQueryKey, useListParks } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import { Megaphone, AlertTriangle, Info } from "lucide-react";

export default function Announcements() {
  const { data: announcements, isLoading } = useListAnnouncements();
  const { data: parks = [] } = useListParks();
  const qc = useQueryClient();
  const createMutation = useCreateAnnouncement({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListAnnouncementsQueryKey() }) }
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMutation.mutate({
      data: {
        title: fd.get("title") as string,
        body: fd.get("body") as string,
        priority: fd.get("priority") as any,
        parkId: fd.get("parkId") ? Number(fd.get("parkId")) : null
      }
    });
    e.currentTarget.reset();
  };

  return (
    <>
      <PageHeader title="Mass Broadcasts" description="Send instant push/SMS alerts to all 1,000 residents." />

      <div className="grid lg:grid-cols-3 gap-8">
        <Card className="p-6 h-fit lg:sticky lg:top-8">
          <h3 className="text-lg font-display font-semibold mb-4">New Broadcast</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Priority Level</label>
              <select name="priority" className="w-full p-2.5 border rounded-xl bg-background">
                <option value="normal">Normal (Notice)</option>
                <option value="urgent">Urgent (Weather/Paving)</option>
                <option value="emergency">Emergency (Water Break)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Target Park (Optional)</label>
              <select name="parkId" className="w-full p-2.5 border rounded-xl bg-background">
                <option value="">All Parks</option>
                {parks.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Headline</label>
              <input name="title" required className="w-full p-2.5 border rounded-xl bg-background" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Message Body</label>
              <textarea name="body" required rows={4} className="w-full p-2.5 border rounded-xl bg-background resize-none" />
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              <Megaphone className="w-4 h-4 mr-2" /> Broadcast Now
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-lg font-display font-semibold mb-4">Broadcast History</h3>
          {isLoading && <div>Loading...</div>}
          {announcements?.map(ann => (
            <Card key={ann.id} className={`p-6 border-l-4 ${
              ann.priority === 'emergency' ? 'border-l-destructive bg-destructive/5' : 
              ann.priority === 'urgent' ? 'border-l-amber-500 bg-amber-500/5' : 
              'border-l-primary'
            }`}>
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  {ann.priority === 'emergency' ? <AlertTriangle className="w-5 h-5 text-destructive" /> : 
                   ann.priority === 'urgent' ? <AlertTriangle className="w-5 h-5 text-amber-600" /> :
                   <Info className="w-5 h-5 text-primary" />}
                  <h4 className="font-semibold text-foreground text-lg">{ann.title}</h4>
                </div>
                <Badge variant={ann.priority === 'emergency' ? 'danger' : ann.priority === 'urgent' ? 'warning' : 'default'}>
                  {ann.priority.toUpperCase()}
                </Badge>
              </div>
              <p className="text-sm text-foreground mt-2">{ann.body}</p>
              <div className="mt-4 flex gap-4 text-xs text-muted-foreground font-medium">
                <span>Sent: {new Date(ann.createdAt).toLocaleString()}</span>
                <span>Target: {ann.parkId ? `Park ${ann.parkId}` : 'All Parks (1,000 sites)'}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
