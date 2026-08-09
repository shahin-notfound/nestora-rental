'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod/v4';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useProperty, useUpdateProperty } from '@/hooks/use-properties';
import { useDivisions, useDistricts, useUpazilas, useAreas } from '@/hooks/use-locations';
import { useAuthStore } from '@/stores/auth.store';
import { SectionLoader } from '@/components/shared/loading-spinner';
import { PROPERTY_TYPE_LABELS, AMENITY_LABELS, PREFERENCE_LABELS } from '@/lib/constants';

const editSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().optional(),
  price: z.string().min(1, 'Price is required'),
  address: z.string().min(3, 'Address is required'),
  type: z.enum(['apartment', 'house', 'villa', 'studio', 'commercial']),
  bedrooms: z.string(),
  bathrooms: z.string(),
  area: z.string().optional(),
  floor: z.string().optional(),
  total_floors: z.string().optional(),
});

type EditForm = z.infer<typeof editSchema>;

export default function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuthStore();
  const { data: property, isLoading } = useProperty(id);
  const updateProperty = useUpdateProperty();

  const [divisionId, setDivisionId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [upazilaId, setUpazilaId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [amenities, setAmenities] = useState<Record<string, boolean>>({});

  const { data: divisions } = useDivisions();
  const { data: districts } = useDistricts(divisionId || undefined);
  const { data: upazilas } = useUpazilas(districtId || undefined);
  const { data: areas } = useAreas(upazilaId || undefined);

  const toggleAmenity = (key: string) => setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));

  const {
    register, handleSubmit, reset, control,
    formState: { errors },
  } = useForm<EditForm>({
    resolver: zodResolver(editSchema),
  });

  // Populate form when property loads
  useEffect(() => {
    if (property) {
      reset({
        title: property.title,
        description: property.description || '',
        price: String(property.price),
        address: property.address,
        type: property.type,
        bedrooms: String(property.bedrooms),
        bathrooms: String(property.bathrooms),
        area: property.area ? String(property.area) : '',
        floor: property.floor != null ? String(property.floor) : '',
        total_floors: property.total_floors != null ? String(property.total_floors) : '',
      });

      // Set amenity/preference toggles
      const booleanState: Record<string, boolean> = {};
      for (const key of Object.keys({ ...PREFERENCE_LABELS, ...AMENITY_LABELS })) {
        booleanState[key] = !!(property as any)[key];
      }
      setAmenities(booleanState);
    }
  }, [property, reset]);

  if (isLoading) return <SectionLoader />;
  if (!property) return <div className="py-12 text-center text-muted-foreground">Property not found.</div>;

  const isOwner = user?.id === property.owner_id || user?.role === 'admin';
  if (!isOwner) {
    router.push(`/properties/${id}`);
    return null;
  }

  const onSubmit = (data: EditForm) => {
    const payload: any = {
      title: data.title,
      description: data.description,
      price: Number(data.price),
      address: data.address,
      type: data.type,
      bedrooms: Number(data.bedrooms),
      bathrooms: Number(data.bathrooms),
      area: data.area ? Number(data.area) : undefined,
      floor: data.floor ? Number(data.floor) : undefined,
      total_floors: data.total_floors ? Number(data.total_floors) : undefined,
      area_id: areaId || property.area_id || undefined,
      ...amenities,
    };
    updateProperty.mutate({ id, data: payload }, {
      onSuccess: () => router.push(`/properties/${id}`),
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-bold">Edit Property</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <Card>
          <CardHeader><CardTitle>Basic Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" {...register('title')} />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" rows={4} {...register('description')} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="price">Price (BDT/month)</Label>
                <Input id="price" type="number" step="1" {...register('price')} />
                {errors.price && <p className="text-xs text-destructive">{errors.price.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Controller
                  name="type"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={(v) => v && field.onChange(v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bedrooms">Bedrooms</Label>
                <Input id="bedrooms" type="number" min="0" {...register('bedrooms')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bathrooms">Bathrooms</Label>
                <Input id="bathrooms" type="number" min="0" {...register('bathrooms')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="area">Area (sqft)</Label>
                <Input id="area" type="number" {...register('area')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="floor">Floor</Label>
                <Input id="floor" type="number" min="0" {...register('floor')} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Full Address</Label>
              <Input id="address" {...register('address')} />
              {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader><CardTitle>Location</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Division</Label>
                <Select value={divisionId} onValueChange={(v) => {
                  const val = v === '__none__' ? '' : (v ?? '');
                  setDivisionId(val); setDistrictId(''); setUpazilaId(''); setAreaId('');
                }}>
                  <SelectTrigger className="w-full">
                    <span className={divisionId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                      {divisionId ? divisions?.find((d) => d.id === divisionId)?.name ?? "Select Division" : "Select Division"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select Division</SelectItem>
                    {divisions?.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>District</Label>
                <Select value={districtId} disabled={!divisionId} onValueChange={(v) => {
                  const val = v === '__none__' ? '' : (v ?? '');
                  setDistrictId(val); setUpazilaId(''); setAreaId('');
                }}>
                  <SelectTrigger className="w-full">
                    <span className={districtId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                      {districtId ? districts?.find((d) => d.id === districtId)?.name ?? "Select District" : "Select District"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select District</SelectItem>
                    {districts?.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Upazila / Thana</Label>
                <Select value={upazilaId} disabled={!districtId} onValueChange={(v) => {
                  const val = v === '__none__' ? '' : (v ?? '');
                  setUpazilaId(val); setAreaId('');
                }}>
                  <SelectTrigger className="w-full">
                    <span className={upazilaId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                      {upazilaId ? upazilas?.find((u) => u.id === upazilaId)?.name ?? "Select Upazila" : "Select Upazila"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select Upazila</SelectItem>
                    {upazilas?.map((u) => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Area</Label>
                <Select value={areaId} disabled={!upazilaId} onValueChange={(v) => {
                  const val = v === '__none__' ? '' : (v ?? '');
                  setAreaId(val);
                }}>
                  <SelectTrigger className="w-full">
                    <span className={areaId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                      {areaId ? areas?.find((a) => a.id === areaId)?.name ?? "Select Area" : "Select Area"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">Select Area</SelectItem>
                    {areas?.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {property.location && !divisionId && (
              <p className="text-xs text-muted-foreground mt-2">
                Current: {property.location.area}, {property.location.upazila}, {property.location.district}, {property.location.division}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Preferences */}
        <Card>
          <CardHeader><CardTitle>Preferences</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(PREFERENCE_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleAmenity(key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium border transition-colors ${
                    amenities[key]
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-input hover:bg-accent'
                  }`}
                >
                  {amenities[key] ? '✓ ' : ''}{label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Amenities */}
        <Card>
          <CardHeader><CardTitle>Amenities</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(AMENITY_LABELS).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleAmenity(key)}
                  className={`rounded-full px-4 py-1.5 text-sm font-medium border transition-colors ${
                    amenities[key]
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-foreground border-input hover:bg-accent'
                  }`}
                >
                  {amenities[key] ? '✓ ' : ''}{label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full" size="lg" disabled={updateProperty.isPending}>
          {updateProperty.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Changes
        </Button>
      </form>
    </div>
  );
}
