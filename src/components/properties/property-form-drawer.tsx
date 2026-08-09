"use client";

import { useRef, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { toast } from "sonner";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { useQueryClient } from "@tanstack/react-query";
import {
  useProperty,
  useDeletePropertyImage,
} from "@/hooks/use-properties";
import { propertyService } from "@/services/property.service";
import { getErrorMessage } from "@/lib/utils";
import {
  useDivisions,
  useDistricts,
  useUpazilas,
} from "@/hooks/use-locations";
import {
  PROPERTY_TYPE_LABELS,
  AMENITY_LABELS,
  PREFERENCE_LABELS,
} from "@/lib/constants";
import { SectionLoader } from "@/components/shared/loading-spinner";
import type { Property, PropertyPayload } from "@/types";

const propertySchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
  price: z.string().min(1, "Price is required"),
  address: z.string().min(3, "Address is required"),
  type: z.enum(["apartment", "house", "villa", "studio", "commercial"]),
  bedrooms: z.string(),
  bathrooms: z.string(),
  floor: z.string().optional(),
  total_floors: z.string().optional(),
});

type PropertyFormData = z.infer<typeof propertySchema>;

interface PropertyFormDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  propertyId?: string;
  onSuccess?: () => void;
}

export function PropertyFormDrawer({
  open,
  onOpenChange,
  propertyId,
  onSuccess,
}: PropertyFormDrawerProps) {
  const isEdit = !!propertyId;
  const { data: property, isLoading: propertyLoading } = useProperty(
    isEdit ? propertyId! : "",
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:min-w-2xl flex flex-col overflow-hidden"
      >
        <SheetHeader className="sticky top-0 z-10 border-b bg-popover">
          <SheetTitle>
            {isEdit ? "Edit Property" : "Add New Property"}
          </SheetTitle>
          <SheetDescription>
            {isEdit
              ? "Update your property details below."
              : "Fill in the details to list a new property."}
          </SheetDescription>
        </SheetHeader>

        {!open ? null : isEdit && propertyLoading ? (
          <div className="py-12">
            <SectionLoader />
          </div>
        ) : (
          <DrawerFormBody
            key={propertyId || "new"}
            property={isEdit ? property : undefined}
            propertyId={propertyId}
            isEdit={isEdit}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

interface ImagePreview {
  file: File;
  url: string;
}

interface DrawerFormBodyProps {
  property?: Property;
  propertyId?: string;
  isEdit: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function DrawerFormBody({
  property,
  propertyId,
  isEdit,
  onClose,
  onSuccess,
}: DrawerFormBodyProps) {
  const queryClient = useQueryClient();
  const deleteImage = useDeletePropertyImage();

  const [submitting, setSubmitting] = useState(false);
  const [divisionId, setDivisionId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [upazilaId, setUpazilaId] = useState("");

  const [amenities, setAmenities] = useState<Record<string, boolean>>(() => {
    if (!property) return {};
    const state: Record<string, boolean> = {};
    for (const key of Object.keys({
      ...PREFERENCE_LABELS,
      ...AMENITY_LABELS,
    })) {
      state[key] = !!(property as unknown as Record<string, boolean>)[key];
    }
    return state;
  });

  const [newImages, setNewImages] = useState<ImagePreview[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: divisions } = useDivisions();
  const { data: districts } = useDistricts(divisionId || undefined);
  const { data: upazilas } = useUpazilas(districtId || undefined);

  const toggleAmenity = (key: string) =>
    setAmenities((prev) => ({ ...prev, [key]: !prev[key] }));

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<PropertyFormData>({
    resolver: zodResolver(propertySchema),
    defaultValues: property
      ? {
          title: property.title,
          description: property.description || "",
          price: String(property.price),
          address: property.address,
          type: property.type,
          bedrooms: String(property.bedrooms),
          bathrooms: String(property.bathrooms),
          floor: property.floor != null ? String(property.floor) : "",
          total_floors:
            property.total_floors != null
              ? String(property.total_floors)
              : "",
        }
      : { type: "apartment", bedrooms: "1", bathrooms: "1" },
  });

  const isPending = submitting;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid: File[] = [];
    for (const f of files) {
      if (!allowedTypes.includes(f.type)) {
        toast.error(`"${f.name}" is not a supported format. Use JPG, PNG, or WebP.`);
      } else if (f.size > 5 * 1024 * 1024) {
        toast.error(`"${f.name}" exceeds 5MB limit.`);
      } else {
        valid.push(f);
      }
    }
    if (valid.length) {
      const previews = valid.map((file) => ({ file, url: URL.createObjectURL(file) }));
      setNewImages((prev) => [...prev, ...previews]);
    }
    e.target.value = "";
  };

  const removeNewImage = (index: number) => {
    setNewImages((prev) => {
      URL.revokeObjectURL(prev[index].url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleDeleteExistingImage = (imageId: string) => {
    if (propertyId) {
      deleteImage.mutate({ propertyId, imageId });
    }
  };

  const onSubmit = async (data: PropertyFormData) => {
    const payload: PropertyPayload = {
      title: data.title,
      description: data.description,
      price: Number(data.price),
      address: data.address,
      type: data.type,
      bedrooms: Number(data.bedrooms),
      bathrooms: Number(data.bathrooms),
      floor: data.floor ? Number(data.floor) : undefined,
      total_floors: data.total_floors ? Number(data.total_floors) : undefined,
      ...(amenities as Partial<PropertyPayload>),
    };

    const closeDrawer = () => {
      newImages.forEach((img) => URL.revokeObjectURL(img.url));
      queryClient.invalidateQueries({ queryKey: ["properties"] });
      onClose();
      onSuccess?.();
    };

    if (isEdit && propertyId) {
      setSubmitting(true);
      try {
        await propertyService.update(propertyId, payload);
        if (newImages.length) {
          await propertyService.uploadImages(
            propertyId,
            newImages.map((i) => i.file),
          );
        }
        toast.success("Property updated");
        setTimeout(closeDrawer, 300);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, "Failed to update property"));
      } finally {
        setSubmitting(false);
      }
    } else {
      setSubmitting(true);
      try {
        const created = await propertyService.create(payload);
        if (newImages.length && created?.id) {
          await propertyService.uploadImages(
            created.id,
            newImages.map((i) => i.file),
          );
        }
        toast.success("Property created");
        setTimeout(closeDrawer, 300);
      } catch (error: unknown) {
        toast.error(getErrorMessage(error, "Failed to create property"));
      } finally {
        setSubmitting(false);
      }
    }
  };

  const existingImages = property?.images || [];

  return (
    <form
      id="property-drawer-form"
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-1 flex-col overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto space-y-6 px-4 py-6">
        {/* Basic Details */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Basic Details</h3>

          <div className="space-y-2">
            <Label htmlFor="drawer-title">Title</Label>
            <Input
              id="drawer-title"
              placeholder="Modern 2BR Apartment in Gulshan"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="drawer-description">Description</Label>
            <Textarea
              id="drawer-description"
              placeholder="Describe your property..."
              rows={3}
              {...register("description")}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="drawer-price">Price (BDT/month)</Label>
              <Input
                id="drawer-price"
                type="number"
                step="1"
                placeholder="15000"
                {...register("price")}
              />
              {errors.price && (
                <p className="text-xs text-destructive">
                  {errors.price.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => v && field.onChange(v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PROPERTY_TYPE_LABELS).map(
                        ([key, label]) => (
                          <SelectItem key={key} value={key}>
                            {label}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label htmlFor="drawer-bedrooms">Bedrooms</Label>
              <Input
                id="drawer-bedrooms"
                type="number"
                min="0"
                {...register("bedrooms")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="drawer-bathrooms">Bathrooms</Label>
              <Input
                id="drawer-bathrooms"
                type="number"
                min="0"
                {...register("bathrooms")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="drawer-floor">Floor</Label>
              <Input
                id="drawer-floor"
                type="number"
                min="0"
                placeholder="3"
                {...register("floor")}
              />
            </div>
          </div>
        </div>

        {/* Images */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Images</h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {existingImages.map((img) => (
              <div
                key={img.id}
                className="group relative aspect-square rounded-lg overflow-hidden border bg-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleDeleteExistingImage(img.id)}
                  className="absolute top-1 right-1 rounded-full bg-destructive p-1 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {newImages.map((img, i) => (
              <div
                key={img.url}
                className="group relative aspect-square rounded-lg overflow-hidden border bg-muted"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeNewImage(i)}
                  className="absolute top-1 right-1 rounded-full bg-destructive p-1 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-muted-foreground/25 text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <ImagePlus className="h-5 w-5" />
              <span className="text-[10px] font-medium">Add</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <p className="text-[11px] text-muted-foreground">
            JPG, PNG, or WebP. Max 5MB each, up to 20 images.
          </p>
        </div>

        {/* Location */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">Location</h3>

          <div className="space-y-2">
            <Label htmlFor="drawer-address">Full Address</Label>
            <Input
              id="drawer-address"
              placeholder="5/B Lichu Bagan, Amborkhana, Sylhet"
              {...register("address")}
            />
            {errors.address && (
              <p className="text-xs text-destructive">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-2">
              <Label>Division</Label>
              <Select
                value={divisionId}
                onValueChange={(v) => {
                  const val = v === "__none__" ? "" : (v ?? "");
                  setDivisionId(val);
                  setDistrictId("");
                  setUpazilaId("");
                }}
              >
                <SelectTrigger className="w-full">
                  <span className={divisionId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                    {divisionId ? divisions?.find((d) => d.id === divisionId)?.name ?? "Select Division" : "Select Division"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select Division</SelectItem>
                  {divisions?.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>District</Label>
              <Select
                value={districtId}
                disabled={!divisionId}
                onValueChange={(v) => {
                  const val = v === "__none__" ? "" : (v ?? "");
                  setDistrictId(val);
                  setUpazilaId("");
                }}
              >
                <SelectTrigger className="w-full">
                  <span className={districtId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                    {districtId ? districts?.find((d) => d.id === districtId)?.name ?? "Select District" : "Select District"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select District</SelectItem>
                  {districts?.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Upazila / Thana</Label>
              <Select
                value={upazilaId}
                disabled={!districtId}
                onValueChange={(v) => {
                  const val = v === "__none__" ? "" : (v ?? "");
                  setUpazilaId(val);
                }}
              >
                <SelectTrigger className="w-full">
                  <span className={upazilaId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                    {upazilaId ? upazilas?.find((u) => u.id === upazilaId)?.name ?? "Select Upazila" : "Select Upazila"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Select Upazila</SelectItem>
                  {upazilas?.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {isEdit && property?.location && !divisionId && (
            <p className="text-xs text-muted-foreground">
              Current: {property.location.area},{" "}
              {property.location.upazila}, {property.location.district},{" "}
              {property.location.division}
            </p>
          )}
        </div>

        {/* Preferences */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Preferences</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(PREFERENCE_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleAmenity(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  amenities[key]
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground hover:bg-muted/70"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Amenities */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold">Amenities</h3>
          <div className="flex flex-wrap gap-2">
            {Object.entries(AMENITY_LABELS).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleAmenity(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  amenities[key]
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground hover:bg-muted/70"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <SheetFooter className="sticky bottom-0 z-10 border-t bg-popover">
        <div className="flex w-full gap-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="submit" className="flex-1" disabled={isPending}>
            {isPending && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            {isEdit ? "Save Changes" : "Create Property"}
          </Button>
        </div>
      </SheetFooter>
    </form>
  );
}
