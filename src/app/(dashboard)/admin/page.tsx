'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Users, Building2, CalendarCheck, BadgeCheck, CheckCircle2, XCircle, Loader2, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuthStore } from '@/stores/auth.store';
import { useProperties } from '@/hooks/use-properties';
import { useBookings } from '@/hooks/use-bookings';
import { useVerificationQueue, useAdminVerifyId, useAdminVerifyProperty } from '@/hooks/use-verification';
import { SectionLoader } from '@/components/shared/loading-spinner';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

type Tab = 'overview' | 'verification';

export default function AdminPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [tab, setTab] = useState<Tab>('overview');
  const { data: propResponse, isLoading: pLoading } = useProperties();
  const { data: bookings, isLoading: bLoading } = useBookings();
  const { data: queue, isLoading: qLoading } = useVerificationQueue();
  const verifyId = useAdminVerifyId();
  const verifyProperty = useAdminVerifyProperty();

  const [rejectNote, setRejectNote] = useState('');
  const [rejectUserId, setRejectUserId] = useState<string | null>(null);
  const [viewDocUrl, setViewDocUrl] = useState<string | null>(null);

  const properties = propResponse?.data;
  const propMeta = propResponse?.meta;

  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, router]);

  if (user?.role !== 'admin') return null;
  if (pLoading || bLoading) return <SectionLoader />;

  const totalProperties = propMeta?.total ?? 0;
  const totalBookings = bookings?.length ?? 0;
  const pendingBookings = bookings?.filter((b) => b.status === 'pending').length ?? 0;
  const activeProperties = properties?.filter((p) => p.is_available).length ?? 0;
  const pendingVerifications = (queue?.stats.pending_id_count ?? 0) + (queue?.stats.unverified_property_count ?? 0);

  const handleVerifyId = async (userId: string, action: 'approve' | 'reject', note?: string) => {
    try {
      await verifyId.mutateAsync({ userId, action, note });
      toast.success(`ID ${action === 'approve' ? 'approved' : 'rejected'}`);
      setRejectUserId(null);
      setRejectNote('');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed'));
    }
  };

  const handleVerifyProperty = async (propertyId: string, action: 'approve' | 'reject') => {
    try {
      await verifyProperty.mutateAsync({ propertyId, action });
      toast.success(`Property ${action === 'approve' ? 'verified' : 'rejected'}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5" />
        <h1 className="text-lg font-semibold">Admin Dashboard</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === 'overview' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
        <button
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${tab === 'verification' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          onClick={() => setTab('verification')}
        >
          Verification
          {pendingVerifications > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
              {pendingVerifications}
            </span>
          )}
        </button>
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total Properties</CardTitle>
                <Building2 className="h-3.5 w-3.5 text-muted-foreground/70" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalProperties}</p>
                <p className="text-xs text-muted-foreground">{activeProperties} active</p>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Total Bookings</CardTitle>
                <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground/70" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{totalBookings}</p>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Pending Approvals</CardTitle>
                <Users className="h-3.5 w-3.5 text-muted-foreground/70" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingBookings}</p>
              </CardContent>
            </Card>
            <Card className="border-border/40">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">Pending Verifications</CardTitle>
                <BadgeCheck className="h-3.5 w-3.5 text-muted-foreground/70" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingVerifications}</p>
              </CardContent>
            </Card>
          </div>

          <Card className="border-border/40">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">All Recent Bookings</CardTitle>
            </CardHeader>
            <CardContent>
              {!bookings?.length ? (
                <p className="text-sm text-muted-foreground text-center py-4">No bookings yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-2 font-medium">Property</th>
                        <th className="pb-2 font-medium">User</th>
                        <th className="pb-2 font-medium">Dates</th>
                        <th className="pb-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.slice(0, 10).map((b) => (
                        <tr key={b.id} className="border-b last:border-0">
                          <td className="py-2">{b.property_title}</td>
                          <td className="py-2">{b.user_name}</td>
                          <td className="py-2 text-muted-foreground">
                            {new Date(b.start_date).toLocaleDateString()} - {new Date(b.end_date).toLocaleDateString()}
                          </td>
                          <td className="py-2 capitalize">{b.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {tab === 'verification' && (
        <>
          {qLoading ? <SectionLoader /> : (
            <div className="space-y-6">
              {/* Pending ID Verifications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Pending ID Verifications ({queue?.pending_ids.length ?? 0})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!queue?.pending_ids.length ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No pending ID verifications.</p>
                  ) : (
                    <div className="space-y-3">
                      {queue.pending_ids.map((u: any) => (
                        <div key={u.id} className="flex items-center justify-between rounded-lg border p-3">
                          <div className="flex items-center gap-3">
                            {u.avatar_url ? (
                              <img src={u.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                            ) : (
                              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                                {u.name[0]}
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold">{u.name}</p>
                              <p className="text-xs text-muted-foreground">{u.email} | {u.role}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {u.id_document_url && (
                              <Button size="sm" variant="outline" onClick={() => setViewDocUrl(u.id_document_url)}>
                                <FileText className="h-3.5 w-3.5 mr-1" /> View Doc
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 hover:bg-green-50"
                              onClick={() => handleVerifyId(u.id, 'approve')}
                              disabled={verifyId.isPending}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => setRejectUserId(u.id)}
                              disabled={verifyId.isPending}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Unverified Properties */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Unverified Properties ({queue?.unverified_properties.length ?? 0})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!queue?.unverified_properties.length ? (
                    <p className="text-sm text-muted-foreground text-center py-4">All properties are verified.</p>
                  ) : (
                    <div className="space-y-3">
                      {queue.unverified_properties.map((p: any) => (
                        <div key={p.id} className="flex items-center justify-between rounded-lg border p-3">
                          <div className="flex items-center gap-3">
                            {p.image_url ? (
                              <img src={p.image_url} alt="" className="h-12 w-16 rounded object-cover" />
                            ) : (
                              <div className="h-12 w-16 rounded bg-muted flex items-center justify-center">
                                <Building2 className="h-5 w-5 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold">{p.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {p.owner_name} | {p.type} | ৳{p.price?.toLocaleString()}/month
                              </p>
                              <p className="text-xs text-muted-foreground">{p.address}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => router.push(`/properties/${p.id}`)}
                            >
                              View
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 hover:bg-green-50"
                              onClick={() => handleVerifyProperty(p.id, 'approve')}
                              disabled={verifyProperty.isPending}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50"
                              onClick={() => handleVerifyProperty(p.id, 'reject')}
                              disabled={verifyProperty.isPending}
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Reject ID Dialog */}
          <Dialog open={!!rejectUserId} onOpenChange={(open) => { if (!open) setRejectUserId(null); }}>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle>Reject ID Verification</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Input
                  placeholder="Reason for rejection (optional)"
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setRejectUserId(null)}>Cancel</Button>
                  <Button
                    variant="destructive"
                    onClick={() => rejectUserId && handleVerifyId(rejectUserId, 'reject', rejectNote || undefined)}
                    disabled={verifyId.isPending}
                  >
                    {verifyId.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Reject
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* View Document Dialog */}
          <Dialog open={!!viewDocUrl} onOpenChange={(open) => { if (!open) setViewDocUrl(null); }}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>ID Document</DialogTitle>
              </DialogHeader>
              {viewDocUrl && (
                viewDocUrl.startsWith('data:application/pdf') ? (
                  <iframe src={viewDocUrl} className="w-full h-[500px] rounded" />
                ) : (
                  <img src={viewDocUrl} alt="ID Document" className="w-full rounded" />
                )
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
