import React from 'react';
import { Check } from 'lucide-react';
import { FEMALE_AVATAR_PRESETS, MALE_AVATAR_PRESETS } from '../shared/avatars';

interface AvatarPickerGridProps {
  role: 'male' | 'female';
  selectedUrl: string;
  onSelect: (url: string) => void;
  title?: string;
  subtitle?: string;
}

export const AvatarPickerGrid: React.FC<AvatarPickerGridProps> = ({
  role,
  selectedUrl,
  onSelect,
  title = 'Choose your profile avatar',
  subtitle = 'Select an AI-generated avatar visible to others',
}) => {
  const presets = role === 'female' ? FEMALE_AVATAR_PRESETS : MALE_AVATAR_PRESETS;

  return (
    <div className="space-y-2.5">
      <div>
        <div className="text-xs font-bold text-[#301050]">{title}</div>
        {subtitle && <p className="text-[11px] text-[#6B5082] mt-0.5">{subtitle}</p>}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {presets.map((item) => {
          const isSelected = selectedUrl === item.url;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.url)}
              className={`relative rounded-2xl p-1.5 border transition cursor-pointer flex flex-col items-center gap-1 ${
                isSelected
                  ? 'border-[#F10082] bg-[#FFF0F8] ring-2 ring-[#F10082]/30 shadow-sm'
                  : 'border-[#EED9F0] bg-white hover:border-[#F10082]/50'
              }`}
            >
              <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#F7ECFF]">
                <img src={item.url} alt={item.label} loading="eager" decoding="async" className="w-full h-full object-cover" />
                {isSelected && (
                  <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full jod-gradient text-white flex items-center justify-center shadow">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
              <span className={`text-[10.5px] font-bold ${isSelected ? 'text-[#F10082]' : 'text-[#52356B]'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
