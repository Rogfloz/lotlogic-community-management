import { useListBulletins, useUpdateBulletin, getListBulletinsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import { Check, X } from "lucide-react";

export default function Bulletins() {
  const { data: bulletins, isLoading } = useListBulletins();
  const qc = useQueryClient();
  const updateMutation = useUpdateBulletin({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListBulletinsQueryKey() }) }
  });

  return (
    <>
      <PageHeader title="Community Bulletin Board" description="Moderate resident posts and classifieds." />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading && <div>Loading...</div>}
        {bulletins?.map(b => (
          <Card key={b.id} className="flex flex-col">
            <div className="p-5 border-b border-border flex justify-between items-start">
              <div>
                <Badge variant="default" className="mb-2 uppercase">{b.category.replace('_', ' ')}</Badge>
                <h3 className="font-display font-bold text-lg leading-tight">{b.title}</h3>
                <p className="text-xs text-muted-foreground mt-1">Site {b.siteNumber} • {new Date(b.createdAt).toLocaleDateString()}</p>
              </div>
              <Badge variant={b.status === 'approved' ? 'success' : b.status === 'rejected' ? 'danger' : 'warning'}>
                {b.status}
              </Badge>
            </div>
            <div className="p-5 flex-1 bg-muted/10">
              <p className="text-sm text-foreground whitespace-pre-wrap">{b.body}</p>
            </div>
            {b.status === 'pending' && (
              <div className="p-4 border-t border-border flex gap-3">
                <Button 
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700" 
                  onClick={() => updateMutation.mutate({ id: b.id, data: { status: 'approved' } })}
                  disabled={updateMutation.isPending}
                >
                  <Check className="w-4 h-4 mr-2" /> Approve
                </Button>
                <Button 
                  variant="destructive" 
                  className="flex-1"
                  onClick={() => updateMutation.mutate({ id: b.id, data: { status: 'rejected' } })}
                  disabled={updateMutation.isPending}
                >
                  <X className="w-4 h-4 mr-2" /> Reject
                </Button>
              </div>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
