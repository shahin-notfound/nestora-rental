'use client';

import { use } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useInvoice } from '@/hooks/use-payments';
import { SectionLoader } from '@/components/shared/loading-spinner';
import { formatCurrency } from '@/lib/utils';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_COLORS } from '@/lib/constants';

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: invoice, isLoading } = useInvoice(id);

  if (isLoading) return <SectionLoader />;
  if (!invoice) return <div className="py-12 text-center text-muted-foreground">Invoice not found.</div>;

  const handlePrint = () => window.print();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Download className="mr-1.5 h-4 w-4" /> Print / Save PDF
        </Button>
      </div>

      <Card className="border-border/40">
        <CardContent className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border bg-background">
                <Building2 className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold">Nestora</span>
            </div>
            <div className="text-right">
              <p className="text-lg font-bold">INVOICE</p>
              <p className="text-sm text-muted-foreground">{invoice.invoice_number}</p>
              <Badge className={PAYMENT_STATUS_COLORS[invoice.status] ?? ''} variant="outline">
                {invoice.status}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Date & Method */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Date</p>
              <p className="font-medium">{new Date(invoice.date).toLocaleDateString()}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Payment Method</p>
              <p className="font-medium">{PAYMENT_METHOD_LABELS[invoice.payment_method] ?? invoice.payment_method}</p>
            </div>
            {invoice.transaction_id && (
              <div>
                <p className="text-muted-foreground">Transaction ID</p>
                <p className="font-medium font-mono text-xs">{invoice.transaction_id}</p>
              </div>
            )}
          </div>

          <Separator />

          {/* Parties */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Bill From (Owner)</p>
              <p className="font-medium">{invoice.owner.name}</p>
              <p className="text-muted-foreground">{invoice.owner.email}</p>
              {invoice.owner.phone && <p className="text-muted-foreground">{invoice.owner.phone}</p>}
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Bill To (Renter)</p>
              <p className="font-medium">{invoice.renter.name}</p>
              <p className="text-muted-foreground">{invoice.renter.email}</p>
              {invoice.renter.phone && <p className="text-muted-foreground">{invoice.renter.phone}</p>}
            </div>
          </div>

          <Separator />

          {/* Line items */}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Details</p>
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left p-2 font-medium">Description</th>
                    <th className="text-right p-2 font-medium">Qty</th>
                    <th className="text-right p-2 font-medium">Rate</th>
                    <th className="text-right p-2 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t">
                    <td className="p-2">
                      <p className="font-medium">{invoice.property.title}</p>
                      <p className="text-xs text-muted-foreground">{invoice.property.address}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(invoice.booking.start_date).toLocaleDateString()} — {new Date(invoice.booking.end_date).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="p-2 text-right">{invoice.booking.months} {invoice.booking.months === 1 ? 'month' : 'months'}</td>
                    <td className="p-2 text-right">{formatCurrency(invoice.booking.price_per_month)}</td>
                    <td className="p-2 text-right font-medium">{formatCurrency(invoice.subtotal)}</td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t bg-muted/30">
                    <td colSpan={3} className="p-2 text-right font-bold">Total</td>
                    <td className="p-2 text-right font-bold text-primary">{formatCurrency(invoice.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Refund note */}
          {invoice.refunded && invoice.refund_reason && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/20 p-3 text-sm">
              <p className="font-medium text-red-600">Refunded</p>
              <p className="text-red-600/80">{invoice.refund_reason}</p>
            </div>
          )}

          <Separator />

          <p className="text-xs text-center text-muted-foreground">
            Thank you for using Nestora. This is a computer-generated invoice.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
