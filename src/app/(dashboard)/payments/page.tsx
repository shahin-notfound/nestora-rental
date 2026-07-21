'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CreditCard, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePayments, useConfirmCashPayment, useRefundPayment } from '@/hooks/use-payments';
import { useAuthStore } from '@/stores/auth.store';
import { SectionLoader } from '@/components/shared/loading-spinner';
import { EmptyState } from '@/components/shared/empty-state';
import { formatCurrency } from '@/lib/utils';
import { PAYMENT_STATUS_COLORS, PAYMENT_METHOD_LABELS } from '@/lib/constants';

export default function PaymentsPage() {
  const { user } = useAuthStore();
  const { data: payments, isLoading } = usePayments();
  const confirmCash = useConfirmCashPayment();
  const refundPayment = useRefundPayment();
  const isOwnerOrAdmin = user?.role === 'owner' || user?.role === 'admin';

  const [statusFilter, setStatusFilter] = useState('all');
  const [refundDialog, setRefundDialog] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');

  const filtered = statusFilter === 'all'
    ? payments
    : payments?.filter((p) => p.status === statusFilter);

  const handleRefund = () => {
    if (!refundDialog || !refundReason.trim()) return;
    refundPayment.mutate(
      { id: refundDialog, reason: refundReason },
      { onSuccess: () => { setRefundDialog(null); setRefundReason(''); } }
    );
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">Payments</h1>
        <p className="text-muted-foreground">
          {isOwnerOrAdmin ? 'Track payments for your properties' : 'Your payment history'}
        </p>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-4">
        <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="refunded">Refunded</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <SectionLoader />
      ) : !filtered?.length ? (
        <EmptyState
          icon={CreditCard}
          title="No payments found"
          description={
            user?.role === 'renter'
              ? 'Payments will appear here when you pay for confirmed bookings.'
              : 'Payments received from renters will appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((payment) => (
            <Card key={payment.id} className="border-border/40 transition-colors hover:border-border">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold">{payment.property_title}</p>
                  <p className="text-xs text-muted-foreground">
                    {isOwnerOrAdmin && payment.user_name ? `${payment.user_name} · ` : ''}
                    {payment.start_date && new Date(payment.start_date).toLocaleDateString()} - {payment.end_date && new Date(payment.end_date).toLocaleDateString()}
                  </p>
                  <p className="text-sm font-medium">{formatCurrency(payment.amount)}</p>
                  <p className="text-xs text-muted-foreground">
                    via {PAYMENT_METHOD_LABELS[payment.method] ?? payment.method}
                    {payment.transaction_id && ` · TxnID: ${payment.transaction_id}`}
                  </p>
                  {payment.invoice_number && (
                    <p className="text-xs text-muted-foreground">Invoice: {payment.invoice_number}</p>
                  )}
                  {payment.refund_reason && (
                    <p className="text-xs text-red-600">Refund: {payment.refund_reason}</p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Badge className={PAYMENT_STATUS_COLORS[payment.status] ?? ''} variant="outline">
                    {payment.status}
                  </Badge>

                  <div className="flex gap-1">
                    {/* View invoice for completed payments */}
                    {(payment.status === 'completed' || payment.status === 'refunded') && (
                      <Link href={`/payments/${payment.id}`}>
                        <Button size="sm" variant="outline">Invoice</Button>
                      </Link>
                    )}

                    {/* Owner confirm cash payment */}
                    {payment.status === 'pending' && payment.method === 'cash' && isOwnerOrAdmin && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => confirmCash.mutate(payment.id)}
                        disabled={confirmCash.isPending}
                      >
                        Confirm
                      </Button>
                    )}

                    {/* Owner/admin refund */}
                    {payment.status === 'completed' && isOwnerOrAdmin && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => setRefundDialog(payment.id)}
                      >
                        Refund
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Refund Dialog */}
      <Dialog open={!!refundDialog} onOpenChange={(open) => { if (!open) { setRefundDialog(null); setRefundReason(''); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Issue Refund</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Textarea
                placeholder="Why is this payment being refunded?"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => { setRefundDialog(null); setRefundReason(''); }}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleRefund}
                disabled={!refundReason.trim() || refundPayment.isPending}
              >
                {refundPayment.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirm Refund
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
