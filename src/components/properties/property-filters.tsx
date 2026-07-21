'use client';

import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDivisions, useDistricts, useUpazilas, useAreas } from '@/hooks/use-locations';
import {
  PROPERTY_TYPE_LABELS, AMENITY_LABELS, PREFERENCE_LABELS,
  BEDROOM_OPTIONS, BATHROOM_OPTIONS,
} from '@/lib/constants';
import type { PropertyFilters } from '@/types';

interface PropertyFiltersPanelProps {
  filters: PropertyFilters;
  onChange: (filters: PropertyFilters) => void;
}

export function PropertyFiltersPanel({ filters, onChange }: PropertyFiltersPanelProps) {
  const [divisionId, setDivisionId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [upazilaId, setUpazilaId] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data: divisions } = useDivisions();
  const { data: districts } = useDistricts(divisionId || undefined);
  const { data: upazilas } = useUpazilas(districtId || undefined);
  const { data: areas } = useAreas(upazilaId || undefined);

  const update = (partial: Partial<PropertyFilters>) => {
    onChange({ ...filters, ...partial, page: 1 });
  };

  // Count active filters
  const activeCount = [
    filters.division_id, filters.district_id, filters.upazila_id, filters.area_id,
    filters.type, filters.min_price, filters.max_price,
    filters.bedrooms, filters.bathrooms,
    filters.is_furnished, filters.family_friendly, filters.bachelor_friendly,
    filters.female_friendly, filters.pet_friendly,
    filters.has_parking, filters.has_lift, filters.has_balcony,
    filters.has_generator, filters.has_internet, filters.has_gas,
    filters.has_security, filters.has_cctv, filters.has_ac, filters.has_geyser,
  ].filter(Boolean).length;

  const clearAll = () => {
    setDivisionId('');
    setDistrictId('');
    setUpazilaId('');
    onChange({ page: 1, limit: filters.limit, sort: filters.sort, search: filters.search, owner_id: filters.owner_id });
  };

  const filterContent = (
    <div className="space-y-6">
      {/* Location */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Location</h3>
        <div className="grid gap-2">
          <Select value={divisionId} onValueChange={(v) => {
            const val = v === '__all__' ? '' : (v ?? '');
            setDivisionId(val);
            setDistrictId('');
            setUpazilaId('');
            update({ division_id: val || undefined, district_id: undefined, upazila_id: undefined, area_id: undefined });
          }}>
            <SelectTrigger className="w-full">
              <span className={divisionId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                {divisionId ? divisions?.find((d) => d.id === divisionId)?.name ?? "All Divisions" : "All Divisions"}
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Divisions</SelectItem>
              {divisions?.map((d) => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {divisionId && (
            <Select value={districtId} onValueChange={(v) => {
              const val = v === '__all__' ? '' : (v ?? '');
              setDistrictId(val);
              setUpazilaId('');
              update({ district_id: val || undefined, upazila_id: undefined, area_id: undefined });
            }}>
              <SelectTrigger className="w-full">
                <span className={districtId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                  {districtId ? districts?.find((d) => d.id === districtId)?.name ?? "All Districts" : "All Districts"}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Districts</SelectItem>
                {districts?.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {districtId && (
            <Select value={upazilaId} onValueChange={(v) => {
              const val = v === '__all__' ? '' : (v ?? '');
              setUpazilaId(val);
              update({ upazila_id: val || undefined, area_id: undefined });
            }}>
              <SelectTrigger className="w-full">
                <span className={upazilaId ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                  {upazilaId ? upazilas?.find((u) => u.id === upazilaId)?.name ?? "All Upazilas" : "All Upazilas"}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Upazilas</SelectItem>
                {upazilas?.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {upazilaId && areas && areas.length > 0 && (
            <Select value={filters.area_id || ''} onValueChange={(v) => {
              const val = v === '__all__' ? '' : (v ?? '');
              update({ area_id: val || undefined });
            }}>
              <SelectTrigger className="w-full">
                <span className={filters.area_id ? "flex flex-1 text-left" : "flex flex-1 text-left text-muted-foreground"}>
                  {filters.area_id ? areas?.find((a) => a.id === filters.area_id)?.name ?? "All Areas" : "All Areas"}
                </span>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">All Areas</SelectItem>
                {areas.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Property Type */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Property Type</h3>
        <Select value={filters.type || ''} onValueChange={(v) => {
          const val = v === '__all__' ? '' : (v ?? '');
          update({ type: val || undefined });
        }}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">All Types</SelectItem>
            {Object.entries(PROPERTY_TYPE_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Budget */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Budget (BDT/month)</h3>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label className="text-xs text-muted-foreground">Min</Label>
            <Input
              type="number"
              placeholder="0"
              value={filters.min_price ?? ''}
              onChange={(e) => update({ min_price: e.target.value ? Number(e.target.value) : undefined })}
            />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Max</Label>
            <Input
              type="number"
              placeholder="Any"
              value={filters.max_price ?? ''}
              onChange={(e) => update({ max_price: e.target.value ? Number(e.target.value) : undefined })}
            />
          </div>
        </div>
      </div>

      {/* Bedrooms & Bathrooms */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Rooms</h3>
        <div className="grid grid-cols-2 gap-2">
          <Select value={String(filters.bedrooms ?? '')} onValueChange={(v) => update({ bedrooms: v ? Number(v) : undefined })}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Bedrooms" />
            </SelectTrigger>
            <SelectContent>
              {BEDROOM_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={String(filters.bathrooms ?? '')} onValueChange={(v) => update({ bathrooms: v ? Number(v) : undefined })}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Bathrooms" />
            </SelectTrigger>
            <SelectContent>
              {BATHROOM_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Preferences */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Preferences</h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PREFERENCE_LABELS).map(([key, label]) => {
            const isActive = filters[key as keyof PropertyFilters] === 'true';
            return (
              <button
                key={key}
                onClick={() => update({ [key]: isActive ? undefined : 'true' })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Amenities */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Amenities</h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(AMENITY_LABELS).map(([key, label]) => {
            const isActive = filters[key as keyof PropertyFilters] === 'true';
            return (
              <button
                key={key}
                onClick={() => update({ [key]: isActive ? undefined : 'true' })}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/70 hover:text-foreground'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clear All */}
      {activeCount > 0 && (
        <Button variant="outline" size="sm" onClick={clearAll} className="w-full">
          <X className="mr-2 h-3 w-3" /> Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop: Inline sidebar */}
      <div className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-0 rounded-lg border border-border/40 bg-card p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
              Filters
            </h2>
            {activeCount > 0 && (
              <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-medium text-background">{activeCount}</span>
            )}
          </div>
          {filterContent}
        </div>
      </div>

      {/* Mobile: Bottom sheet trigger */}
      <div className="lg:hidden">
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger render={
            <button className="fixed bottom-20 right-4 z-30 flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-lg">
              <SlidersHorizontal className="h-4 w-4" />
              Filters{activeCount > 0 ? ` (${activeCount})` : ''}
            </button>
          } />
          <SheetContent side="bottom" className="h-[80vh] overflow-y-auto rounded-t-2xl px-4 pb-8 pt-6">
            <h2 className="font-semibold text-lg mb-4">Filters</h2>
            {filterContent}
            <Button className="w-full mt-4" onClick={() => setSheetOpen(false)}>
              Show Results
            </Button>
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
