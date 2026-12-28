import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { API_BASE } from '../client/JodContext';

export interface SelectedLocation {
  city: string;
  label?: string;
  latitude?: number;
  longitude?: number;
}

interface CityAutocompleteInputProps {
  label?: string;
  value: string;
  placeholder?: string;
  onChangeText: (city: string) => void;
  onSelectLocation?: (loc: SelectedLocation) => void;
}

export function calcDistanceKm(lat1?: number, lng1?: number, lat2?: number, lng2?: number): number | null {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return null;
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export const CityAutocompleteInput: React.FC<CityAutocompleteInputProps> = ({
  label = 'City',
  value,
  placeholder = 'Search city (e.g. Hyderabad)',
  onChangeText,
  onSelectLocation,
}) => {
  const [suggestions, setSuggestions] = useState<SelectedLocation[]>([]);
  const [open, setOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 2 || !open) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/location/suggest?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      } catch {
        setSuggestions([]);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [value, open]);

  const handleDetect = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `${API_BASE}/api/location/reverse?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.location?.city) {
              onChangeText(data.location.city);
              onSelectLocation?.(data.location);
            }
          }
        } finally {
          setDetecting(false);
          setOpen(false);
        }
      },
      () => setDetecting(false),
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  return (
    <div ref={wrapRef} className="relative">
      {label && <span className="block text-xs font-bold text-[#301050] mb-1.5">{label}</span>}
      <div className="relative">
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChangeText(e.target.value);
            setOpen(true);
          }}
          className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-20 text-sm text-[#301050] transition"
        />
        <button
          type="button"
          onClick={handleDetect}
          disabled={detecting}
          title="Detect my city"
          className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl bg-[#FCE5F4] text-[#F10082] hover:bg-[#FAD1EC] text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
        >
          <LocateFixed className="w-3.5 h-3.5" />
          <span>{detecting ? '...' : 'Auto'}</span>
        </button>
      </div>
      {open && suggestions.length > 0 && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 bg-white border border-[#EED9F0] rounded-2xl shadow-xl overflow-hidden max-h-52 overflow-y-auto">
          {suggestions.map((s, idx) => (
            <button
              key={`${s.label}-${idx}`}
              type="button"
              onClick={() => {
                onChangeText(s.city);
                onSelectLocation?.(s);
                setOpen(false);
              }}
              className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-[#FFF5FA] border-b last:border-b-0 border-[#F7E8F8] flex items-center gap-2 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F10082] shrink-0" />
              <div className="truncate">
                <span className="font-bold text-[#301050]">{s.city}</span>
                {s.label && s.label !== s.city && (
                  <span className="text-[#765C89] ml-1.5">{s.label}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
