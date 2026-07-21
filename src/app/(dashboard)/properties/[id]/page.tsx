"use client";

import { use, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Bed,
  Bath,
  Ruler,
  Building2,
  Trash2,
  Loader2,
  CalendarCheck,
  Upload,
  X,
  Eye,
  Pencil,
  Camera,
  MessageSquare,
  Phone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useProperty,
  useDeleteProperty,
  useUpdateProperty,
  useUploadPropertyImages,
  useDeletePropertyImage,
} from "@/hooks/use-properties";
import { useCreateBooking } from "@/hooks/use-bookings";
import { useCreateVisit } from "@/hooks/use-visits";
import { useStartConversation } from "@/hooks/use-chat";
import { useAuthStore } from "@/stores/auth.store";
import { useRecentlyViewedStore } from "@/stores/recently-viewed.store";
import { SectionLoader } from "@/components/shared/loading-spinner";
import { formatCurrency } from "@/lib/utils";
import {
  PROPERTY_TYPE_LABELS,
  AMENITY_LABELS,
  PREFERENCE_LABELS,
} from "@/lib/constants";
import { ImageLightbox } from "@/components/properties/image-lightbox";
import { WishlistButton } from "@/components/properties/wishlist-button";
import { PropertyReviews } from "@/components/properties/property-reviews";
import { PropertyFormDrawer } from "@/components/properties/property-form-drawer";
import { VerifiedBadge } from "@/components/shared/verified-badge";

export default function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuthStore();
  const { data: property, isLoading } = useProperty(id);
  const deleteProperty = useDeleteProperty();
  const updateProperty = useUpdateProperty();
  const uploadImages = useUploadPropertyImages();
  const deleteImage = useDeletePropertyImage();
  const createBooking = useCreateBooking();
  const createVisit = useCreateVisit();
  const startConversation = useStartConversation();
  const addRecentlyViewed = useRecentlyViewedStore((s) => s.addItem);

  const [showBooking, setShowBooking] = useState(false);
  const [showVisit, setShowVisit] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [note, setNote] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitNote, setVisitNote] = useState("");
  const [showMessage, setShowMessage] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Track recently viewed
  useEffect(() => {
    if (property) {
      addRecentlyViewed({
        id: property.id,
        title: property.title,
        price: property.price,
        type: property.type,
        address: property.address,
        image_url: property.images?.[0]?.image_url,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        owner_name: property.owner_name,
        owner_verified: property.owner_verified,
        is_furnished: property.is_furnished,
        has_parking: property.has_parking,
        has_lift: property.has_lift,
        has_generator: property.has_generator,
        location: property.location ? {
          area: property.location.area,
          upazila: property.location.upazila,
          district: property.location.district,
        } : undefined,
      });
    }
  }, [property?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) return <SectionLoader />;
  if (!property)
    return (
      <div className="py-12 text-center text-muted-foreground">
        Property not found.
      </div>
    );

  const isOwner = user?.id === property.owner_id || user?.role === "admin";
  const isRenter = user?.role === "renter";

  const handleDelete = () => {
    if (confirm("Are you sure you want to delete this property?")) {
      deleteProperty.mutate(property.id, {
        onSuccess: () => router.push("/properties"),
      });
    }
  };

  const handleToggleAvailability = () => {
    updateProperty.mutate({
      id: property.id,
      data: { is_available: !property.is_available },
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
      uploadImages.mutate({ id: property.id, files });
    }
    e.target.value = "";
  };

  const handleDeleteImage = (imageId: string) => {
    if (confirm("Delete this image?")) {
      deleteImage.mutate({ propertyId: property.id, imageId });
    }
  };

  const days =
    startDate && endDate
      ? Math.max(
          0,
          Math.ceil(
            (new Date(endDate).getTime() - new Date(startDate).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      : 0;
  const estimatedTotal = days * property.price;

  const handleBook = () => {
    if (!startDate || !endDate || days <= 0) return;
    createBooking.mutate(
      {
        property_id: property.id,
        start_date: startDate,
        end_date: endDate,
        note: note || undefined,
      },
      {
        onSuccess: () => {
          setShowBooking(false);
          router.push("/bookings");
        },
      },
    );
  };

  const images = property.images || [];
  const activePrefs = Object.entries(PREFERENCE_LABELS).filter(
    ([key]) => property[key as keyof typeof property],
  );
  const activeAmenities = Object.entries(AMENITY_LABELS).filter(
    ([key]) => property[key as keyof typeof property],
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold truncate">{property.title}</h1>
            {property.is_verified && (
              <VerifiedBadge size="md" label="Verified" />
            )}
            {!property.is_available && (
              <Badge variant="destructive">Unavailable</Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {property.location
              ? `${property.location.area || property.location.upazila}, ${property.location.district}, ${property.location.division}`
              : property.address}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <WishlistButton propertyId={property.id} />
          {isOwner && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={handleToggleAvailability}
                disabled={updateProperty.isPending}
              >
                {property.is_available ? "Mark Unavailable" : "Mark Available"}
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleteProperty.isPending}
              >
                <Trash2 className="mr-1.5 h-4 w-4" />
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Image Gallery - Airbnb-style grid */}
      <div className="relative">
        {images.length === 0 ? (
          <div className="h-[400px] rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <Camera className="h-10 w-10 mx-auto mb-2 opacity-50" />
              <p>No images</p>
            </div>
          </div>
        ) : images.length === 1 ? (
          <div
            className="h-[400px] rounded-xl overflow-hidden cursor-pointer"
            onClick={() => setLightboxIndex(0)}
          >
            <img
              src={images[0].image_url}
              alt={property.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : images.length === 2 ? (
          <div className="grid grid-cols-2 gap-2 rounded-xl overflow-hidden h-[400px]">
            {images.map((img, i) => (
              <div
                key={img.id}
                className="cursor-pointer overflow-hidden"
                onClick={() => setLightboxIndex(i)}
              >
                <img
                  src={img.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : images.length === 3 ? (
          <div className="grid grid-cols-2 gap-2 rounded-xl overflow-hidden h-[400px]">
            <div
              className="row-span-2 cursor-pointer overflow-hidden"
              onClick={() => setLightboxIndex(0)}
            >
              <img
                src={images[0].image_url}
                alt={property.title}
                className="h-full w-full object-cover"
              />
            </div>
            {images.slice(1, 3).map((img, i) => (
              <div
                key={img.id}
                className="cursor-pointer overflow-hidden"
                onClick={() => setLightboxIndex(i + 1)}
              >
                <img
                  src={img.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 grid-rows-2 gap-2 rounded-xl overflow-hidden h-[400px]">
            <div
              className="col-span-2 row-span-2 cursor-pointer overflow-hidden"
              onClick={() => setLightboxIndex(0)}
            >
              <img
                src={images[0].image_url}
                alt={property.title}
                className="h-full w-full object-cover"
              />
            </div>
            {images.slice(1, 5).map((img, i) => (
              <div
                key={img.id}
                className="cursor-pointer overflow-hidden relative"
                onClick={() => setLightboxIndex(i + 1)}
              >
                <img
                  src={img.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                />
                {i === 3 && images.length > 5 && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-semibold">
                    +{images.length - 5} more
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* View count */}
        {property.view_count != null && property.view_count > 0 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-xs text-white">
            <Eye className="h-3 w-3" /> {property.view_count} views
          </div>
        )}

        {/* Owner image actions */}
        {isOwner && (
          <div className="absolute bottom-3 right-3 flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />
            <Button
              size="sm"
              variant="secondary"
              className="bg-white/90 hover:bg-white shadow"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadImages.isPending}
            >
              {uploadImages.isPending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-1.5 h-4 w-4" />
              )}
              Add Photos
            </Button>
          </div>
        )}
      </div>

      {/* Owner: manage images */}
      {isOwner && images.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative shrink-0 w-20 h-20 rounded-lg overflow-hidden group"
            >
              <img
                src={img.image_url}
                alt=""
                className="h-full w-full object-cover"
              />
              {img.is_primary && (
                <span className="absolute top-0.5 left-0.5 bg-primary text-primary-foreground text-[9px] px-1 rounded">
                  Primary
                </span>
              )}
              <button
                onClick={() => handleDeleteImage(img.id)}
                className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border/40">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold">Details</CardTitle>
                <Badge>
                  {PROPERTY_TYPE_LABELS[property.type] ?? property.type}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {property.description || "No description provided."}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <Bed className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{property.bedrooms} Bedrooms</span>
                </div>
                <div className="flex items-center gap-2">
                  <Bath className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">
                    {property.bathrooms} Bathrooms
                  </span>
                </div>
                {property.area && (
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">{property.area} sq ft</span>
                  </div>
                )}
                {property.floor != null && (
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm">
                      Floor {property.floor}
                      {property.total_floors ? `/${property.total_floors}` : ""}
                    </span>
                  </div>
                )}
              </div>

              {activePrefs.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Preferences</p>
                  <div className="flex flex-wrap gap-2">
                    {activePrefs.map(([key, label]) => (
                      <span
                        key={key}
                        className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {activeAmenities.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Amenities</p>
                  <div className="flex flex-wrap gap-2">
                    {activeAmenities.map(([key, label]) => (
                      <span
                        key={key}
                        className="rounded-full bg-muted px-3 py-1 text-xs font-medium"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Full address */}
              <div className="pt-2 border-t">
                <p className="text-sm">
                  <span className="text-muted-foreground">Address:</span>{" "}
                  <span className="font-medium">{property.address}</span>
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Reviews */}
          <PropertyReviews
            propertyId={property.id}
            ownerId={property.owner_id}
          />
        </div>

        {/* Price & Booking Sidebar */}
        <div>
          <Card className="sticky top-20 border-border/40">
            <CardContent className="p-6 space-y-4">
              <div>
                <p className="text-3xl font-bold text-primary">
                  {formatCurrency(property.price)}
                </p>
                <p className="text-sm text-muted-foreground">per day</p>
              </div>
              <div className="flex items-center gap-2">
                {property.owner_avatar ? (
                  <img
                    src={property.owner_avatar}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-sm font-medium">
                    {property.owner_name?.[0]}
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium flex items-center gap-1">
                    {property.owner_name}
                    {property.owner_verified && <VerifiedBadge />}
                  </p>
                  {property.owner_email && (
                    <p className="text-xs text-muted-foreground truncate">
                      {property.owner_email}{" "}
                      {property.owner_phone && ` • ${property.owner_phone}`}
                    </p>
                  )}
                </div>
              </div>
              {isRenter && property.is_available && (
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    onClick={() => setShowBooking(true)}
                  >
                    <CalendarCheck className="mr-2 h-4 w-4" />
                    Book Now
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowVisit(true)}
                  >
                    <Eye className="mr-2 h-4 w-4" />
                    Request Visit
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => setShowMessage(true)}
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Message Owner
                  </Button>
                </div>
              )}
              {isRenter && !property.is_available && (
                <p className="text-xs text-muted-foreground text-center">
                  This property is currently unavailable.
                </p>
              )}
              {!isRenter && !isOwner && (
                <p className="text-xs text-muted-foreground text-center">
                  Sign in as a renter to book.
                </p>
              )}
              {isOwner && (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setEditDrawerOpen(true)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit Property
                </Button>
              )}

              {/* Contact links */}
              {property.owner_phone && !isOwner && (
                <div className="flex gap-2 pt-2 border-t">
                  <a
                    href={`tel:${property.owner_phone}`}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent transition-colors"
                  >
                    <Phone className="h-4 w-4" /> Call
                  </a>
                  <a
                    href={`https://wa.me/${property.owner_phone?.replace(/[^0-9]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium text-green-600 hover:bg-green-50 transition-colors"
                  >
                    WhatsApp
                  </a>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Lightbox */}
      <ImageLightbox
        images={images}
        initialIndex={lightboxIndex}
        open={lightboxIndex >= 0}
        onClose={() => setLightboxIndex(-1)}
      />

      {/* Booking Dialog */}
      <Dialog open={showBooking} onOpenChange={setShowBooking}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Book {property.title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start_date">Check-in</Label>
                <Input
                  id="start_date"
                  type="date"
                  value={startDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="end_date">Check-out</Label>
                <Input
                  id="end_date"
                  type="date"
                  value={endDate}
                  min={startDate || new Date().toISOString().split("T")[0]}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Note (optional)</Label>
              <Textarea
                id="note"
                placeholder="Any special requests..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            {days > 0 && (
              <div className="rounded-lg bg-muted p-3 space-y-1">
                <div className="flex justify-between text-sm">
                  <span>
                    {formatCurrency(property.price)} x {days}{" "}
                    {days === 1 ? "day" : "days"}
                  </span>
                  <span className="font-medium">
                    {formatCurrency(estimatedTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold border-t pt-1">
                  <span>Total</span>
                  <span className="text-primary">
                    {formatCurrency(estimatedTotal)}
                  </span>
                </div>
              </div>
            )}
            <Button
              className="w-full"
              onClick={handleBook}
              disabled={
                !startDate || !endDate || days <= 0 || createBooking.isPending
              }
            >
              {createBooking.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Confirm Booking
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Visit Dialog */}
      <Dialog open={showVisit} onOpenChange={setShowVisit}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Request a Visit</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Preferred Date & Time</Label>
              <Input
                type="datetime-local"
                value={visitDate}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setVisitDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Note (optional)</Label>
              <Textarea
                placeholder="Anything you'd like the owner to know..."
                value={visitNote}
                onChange={(e) => setVisitNote(e.target.value)}
                rows={3}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => {
                if (!visitDate) return;
                createVisit.mutate(
                  {
                    property_id: property.id,
                    proposed_date: visitDate,
                    note: visitNote || undefined,
                  },
                  {
                    onSuccess: () => {
                      setShowVisit(false);
                      setVisitDate("");
                      setVisitNote("");
                      router.push("/bookings");
                    },
                  },
                );
              }}
              disabled={!visitDate || createVisit.isPending}
            >
              {createVisit.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Send Request
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Message Dialog */}
      <Dialog open={showMessage} onOpenChange={setShowMessage}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Message {property.owner_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              About: {property.title}
            </p>
            <div className="space-y-2">
              <Label>Your Message</Label>
              <Textarea
                placeholder="Hi, I'm interested in this property..."
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                rows={4}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => {
                if (!messageText.trim()) return;
                startConversation.mutate(
                  { property_id: property.id, message: messageText },
                  {
                    onSuccess: (data) => {
                      setShowMessage(false);
                      setMessageText("");
                      router.push(`/messages/${data.conversation_id}`);
                    },
                  },
                );
              }}
              disabled={!messageText.trim() || startConversation.isPending}
            >
              {startConversation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Send Message
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PropertyFormDrawer
        open={editDrawerOpen}
        onOpenChange={setEditDrawerOpen}
        propertyId={property?.id}
      />
    </div>
  );
}
