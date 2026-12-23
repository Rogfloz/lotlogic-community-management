import { useListPayments, useUpdatePayment, getListPaymentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHeader, Card, Badge, Button } from "../components/Layout";
import { DollarSign, Check } from "lucide-react";

export default function Payments() {
  const { data: payments, isLoading } = useListPayments();
  const qc = useQueryClient();
  const updateMutation = useUpdatePayment({
    mutation: { onSuccess: () => qc.invalidateQueries({ queryKey: getListPaymentsQueryKey() }) }
  });

  return (
    <>
      <PageHeader title="Financial Center" description="Track rent, utilities, and late fees." />

      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-muted/50 border-b border-border uppercase tracking-wider text-muted-foreground text-xs font-semibold">
            <tr>
              <th className="px-6 py-4">Site</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Amount</th>
              <th className="px-6 py-4">Due Date</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? <tr><td colSpan={6} className="p-8 text-center">Loading...</td></tr> : null}
            {payments?.map(p => (
              <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-4 font-display font-semibold text-lg">#{p.siteNumber}</td>
                <td className="px-6 py-4 capitalize">{p.type.replace('_', ' ')}</td>
                <td className="px-6 py-4 font-medium text-foreground">${p.amount.toFixed(2)}</td>
                <td className="px-6 py-4 text-muted-foreground">{new Date(p.dueDate).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <Badge variant={p.status === 'paid' ? 'success' : p.status === 'overdue' ? 'danger' : 'warning'}>
                    {p.status.toUpperCase()}
                  </Badge>
                </td>
                <td className="px-6 py-4 text-right">
                  {p.status !== 'paid' && (
                    <Button 
                      size="sm" 
                      onClick={() => updateMutation.mutate({ id: p.id, data: { status: 'paid', paidAt: new Date().toISOString() } })}
                      disabled={updateMutation.isPending}
                    >
                      <Check className="w-4 h-4 mr-1" /> Mark Paid
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
