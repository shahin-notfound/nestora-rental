'use client';

import { useState, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import Cropper from 'react-easy-crop';
import { Loader2, Camera, Mail, Phone, ShieldCheck, Upload, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useAuthStore } from '@/stores/auth.store';
import { authService } from '@/services/auth.service';
import { useSendOtp, useVerifyOtp, useUploadIdDocument } from '@/hooks/use-verification';
import { VerifiedBadge } from '@/components/shared/verified-badge';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  phone: z.string().optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Verification
  const [otpType, setOtpType] = useState<'email' | 'phone' | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const sendOtp = useSendOtp();
  const verifyOtp = useVerifyOtp();
  const uploadIdDoc = useUploadIdDocument();

  const handleSendOtp = async (type: 'email' | 'phone') => {
    try {
      const result = await sendOtp.mutateAsync(type);
      setOtpType(type);
      setOtpCode('');
      toast.success(result.message);
      if (result.code) toast.info(`Dev OTP: ${result.code}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send code'));
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpType) return;
    try {
      const result = await verifyOtp.mutateAsync({ type: otpType, code: otpCode });
      setUser(result.user);
      setOtpType(null);
      setOtpCode('');
      toast.success(result.message);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Invalid code'));
    }
  };

  const handleIdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await uploadIdDoc.mutateAsync(file);
      // Update local user state
      setUser({ ...user!, id_status: 'pending' as any });
      toast.success('ID document submitted for review');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload document'));
    }
  };

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? '', phone: user?.phone ?? '' },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onProfileSubmit = async (data: ProfileForm) => {
    try {
      const updated = await authService.updateProfile(data);
      setUser(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    }
  };

  const onPasswordSubmit = async (data: PasswordForm) => {
    try {
      await authService.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Password changed');
      passwordForm.reset();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change password'));
    }
  };

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAvatarSrc(reader.result as string);
      setShowCropper(true);
    };
    reader.readAsDataURL(file);
  };

  const onCropComplete = useCallback((_: any, croppedPixels: any) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const uploadCroppedAvatar = async () => {
    if (!avatarSrc || !croppedAreaPixels) return;
    setUploading(true);
    try {
      const canvas = document.createElement('canvas');
      const img = new Image();
      img.src = avatarSrc;
      await new Promise((resolve) => (img.onload = resolve));

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(
        img,
        croppedAreaPixels.x, croppedAreaPixels.y,
        croppedAreaPixels.width, croppedAreaPixels.height,
        0, 0,
        croppedAreaPixels.width, croppedAreaPixels.height
      );

      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.9)
      );
      const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
      const updated = await authService.uploadAvatar(file);
      setUser(updated);
      toast.success('Avatar updated');
      setShowCropper(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload avatar'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-lg font-semibold">Profile</h1>

      {/* Avatar */}
      <Card className="border-border/40">
        <CardContent className="flex items-center gap-6 p-6">
          <div className="relative">
            <Avatar className="h-20 w-20">
              {user?.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} />}
              <AvatarFallback className="text-2xl">{user?.name?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <label className="absolute -bottom-1 -right-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
              <Camera className="h-3.5 w-3.5" />
              <input type="file" accept="image/*" className="sr-only" onChange={onFileSelect} />
            </label>
          </div>
          <div>
            <p className="text-lg font-semibold flex items-center gap-1.5">
              {user?.name}
              {user?.id_verified && <VerifiedBadge size="md" />}
            </p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
          </div>
        </CardContent>
      </Card>

      {/* Verification Status */}
      <Card className="border-border/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Verification
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Email */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Email</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            {user?.email_verified ? (
              <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
              </span>
            ) : (
              <Button size="sm" variant="outline" onClick={() => handleSendOtp('email')} disabled={sendOtp.isPending}>
                {sendOtp.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Verify'}
              </Button>
            )}
          </div>

          {/* Phone */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Phone</p>
                <p className="text-xs text-muted-foreground">{user?.phone || 'Not set'}</p>
              </div>
            </div>
            {user?.phone_verified ? (
              <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
              </span>
            ) : user?.phone ? (
              <Button size="sm" variant="outline" onClick={() => handleSendOtp('phone')} disabled={sendOtp.isPending}>
                {sendOtp.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Verify'}
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">Add phone first</span>
            )}
          </div>

          {/* ID Verification (owners only) */}
          {user?.role === 'owner' && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">ID Verification</p>
                  <p className="text-xs text-muted-foreground">
                    {user.id_status === 'none' && 'Upload your NID/passport to get verified'}
                    {user.id_status === 'pending' && 'Under review by admin'}
                    {user.id_status === 'approved' && 'Your identity is verified'}
                    {user.id_status === 'rejected' && 'Rejected — please resubmit'}
                  </p>
                </div>
              </div>
              {user.id_status === 'approved' ? (
                <span className="flex items-center gap-1 text-xs font-medium text-green-600">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                </span>
              ) : user.id_status === 'pending' ? (
                <span className="flex items-center gap-1 text-xs font-medium text-yellow-600">
                  <Clock className="h-3.5 w-3.5" /> Pending
                </span>
              ) : (
                <label className="cursor-pointer">
                  <span className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-accent transition-colors">
                    {uploadIdDoc.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <><Upload className="h-3.5 w-3.5" /> Upload</>}
                  </span>
                  <input type="file" accept="image/*,.pdf" className="sr-only" onChange={handleIdUpload} />
                </label>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* OTP Dialog */}
      <Dialog open={!!otpType} onOpenChange={(open) => { if (!open) setOtpType(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Enter verification code</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            We sent a 6-digit code to your {otpType === 'email' ? 'email' : 'phone'}.
          </p>
          <Input
            placeholder="000000"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            maxLength={6}
            className="text-center text-lg tracking-widest"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOtpType(null)}>Cancel</Button>
            <Button onClick={handleVerifyOtp} disabled={otpCode.length !== 6 || verifyOtp.isPending}>
              {verifyOtp.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Verify
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Profile */}
      <Card className="border-border/40">
        <CardHeader>
          <CardTitle>Edit Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" {...profileForm.register('name')} />
              {profileForm.formState.errors.name && (
                <p className="text-xs text-destructive">{profileForm.formState.errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" {...profileForm.register('phone')} />
            </div>
            <Button type="submit" disabled={profileForm.formState.isSubmitting}>
              {profileForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      <Separator />

      {/* Change Password */}
      <Card className="border-border/40">
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current Password</Label>
              <Input id="currentPassword" type="password" {...passwordForm.register('currentPassword')} />
              {passwordForm.formState.errors.currentPassword && (
                <p className="text-xs text-destructive">{passwordForm.formState.errors.currentPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input id="newPassword" type="password" {...passwordForm.register('newPassword')} />
              {passwordForm.formState.errors.newPassword && (
                <p className="text-xs text-destructive">{passwordForm.formState.errors.newPassword.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input id="confirmPassword" type="password" {...passwordForm.register('confirmPassword')} />
              {passwordForm.formState.errors.confirmPassword && (
                <p className="text-xs text-destructive">{passwordForm.formState.errors.confirmPassword.message}</p>
              )}
            </div>
            <Button type="submit" disabled={passwordForm.formState.isSubmitting}>
              {passwordForm.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Change Password
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Avatar Cropper Dialog */}
      <Dialog open={showCropper} onOpenChange={setShowCropper}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Crop Avatar</DialogTitle>
          </DialogHeader>
          <div className="relative h-64 w-full">
            {avatarSrc && (
              <Cropper
                image={avatarSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowCropper(false)}>Cancel</Button>
            <Button onClick={uploadCroppedAvatar} disabled={uploading}>
              {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Upload
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
