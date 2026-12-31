import React from 'react';
import { Check } from 'lucide-react';
import { JOD_LANGUAGES, normalizeLang } from '../shared/languages';

interface LanguagePickerGridProps {
  selected: string[];
  onChange: (next: string[]) => void;
  maxSelect?: number;
  title?: string;
  subtitle?: string;
  onLimitReached?: () => void;
}

export const LanguagePickerGrid: React.FC<LanguagePickerGridProps> = ({
  selected,
  onChange,
  maxSelect = 3,
  title = 'Preferred languages',
  subtitle,
  onLimitReached,
}) => {
  const normalizedSelected = selected.map(normalizeLang);

  const toggleLanguage = (langName: string) => {
    const norm = normalizeLang(langName);
    const exists = normalizedSelected.includes(norm);
    if (exists) {
      onChange(selected.filter((l) => normalizeLang(l) !== norm));
      return;
    }
    if (maxSelect > 0 && selected.length >= maxSelect) {
      onLimitReached?.();
      return;
    }
    onChange([...selected, langName]);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div>
          <label className="block text-xs font-bold text-[#52356B]">{title}</label>
          {subtitle && <p className="text-[11px] text-[#765C89] mt-0.5">{subtitle}</p>}
        </div>
        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FCE5F4] text-[#7200D7] shrink-0">
          {maxSelect > 0 ? `${selected.length}/${maxSelect} selected` : `${selected.length} selected`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {JOD_LANGUAGES.map((lang) => {
          const isSelected = normalizedSelected.includes(normalizeLang(lang.name));
          return (
            <button
              key={lang.name}
              type="button"
              onClick={() => toggleLanguage(lang.name)}
              className={`relative overflow-hidden rounded-2xl px-3 py-2.5 border text-left transition cursor-pointer flex items-center gap-2.5 ${
                isSelected
                  ? 'bg-gradient-to-r from-[#FF0F80] to-[#7200D7] border-transparent text-white shadow-[0_6px_16px_rgba(241,0,130,0.28)]'
                  : 'bg-white border-[#EED9F0] text-[#301050] hover:border-[#F10082]/60'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                  isSelected
                    ? 'bg-white text-[#7200D7] border-white'
                    : 'border-[#C9B3DC] bg-white'
                }`}
              >
                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <div className="min-w-0 relative z-10">
                <div className="font-display font-bold text-[13px] leading-tight truncate">{lang.name}</div>
                <div className={`text-[11px] leading-tight mt-0.5 ${isSelected ? 'text-white/90' : 'text-[#765C89]'}`}>
                  {lang.native}
                </div>
              </div>
              <span
                aria-hidden="true"
                className={`pointer-events-none select-none absolute -bottom-2 right-1.5 font-extrabold text-[40px] leading-none ${
                  isSelected ? 'text-white/20' : 'text-[#7200D7]/10'
                }`}
              >
                {lang.glyph}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
