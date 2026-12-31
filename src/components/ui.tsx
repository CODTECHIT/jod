import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  Compass,
  Crown,
  Diamond,
  Eye,
  EyeOff,
  FileBarChart,
  Flower2,
  Gift,
  Heart,
  Home,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Plus,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useJod } from '../client/JodContext';
import type { PolicyDocument } from '../shared/types';

export const JodLogo: React.FC<{
  variant?: 'horizontal' | 'stacked';
  className?: string;
  onDark?: boolean;
}> = ({ variant = 'horizontal', className = 'h-9 w-auto', onDark = false }) => {
  const src = variant === 'stacked' ? '/assets/jod-logo-stacked.png' : '/assets/jod-logo-horizontal.png';
  return (
    <img
      src={src}
      alt="JOD"
      loading="eager"
      decoding="sync"
      className={`${className} object-contain select-none ${
        onDark ? 'drop-shadow-[0_2px_10px_rgba(255,255,255,0.45)]' : ''
      }`}
    />
  );
};

const FixedBrandBarContext = createContext(false);

export const FemaleBrandHeader: React.FC = () => {
  const { db, femaleUser, navigate } = useJod();
  const unreadNotifs = useMemo(
    () => (db?.notifications || []).filter((n) => n.userId === femaleUser?.id && !n.read).length,
    [db, femaleUser]
  );
  const onlineStatus = femaleUser?.availabilityStatus || 'Offline';

  return (
    <header className="shrink-0 z-30 flex items-center justify-between px-4 py-2.5 bg-white/85 backdrop-blur-md border-b border-[#F2DCF6]">
      <button
        type="button"
        onClick={() => navigate('F01')}
        className="shrink-0 flex items-center cursor-pointer"
        aria-label="JOD Creator Home"
      >
        <JodLogo
          variant="horizontal"
          className="h-10 w-auto drop-shadow-[0_2px_6px_rgba(241,0,130,0.22)]"
        />
      </button>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate('F02')}
          className={`px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
            onlineStatus === 'Online'
              ? 'bg-[#15994E] text-white'
              : onlineStatus === 'Busy'
                ? 'bg-amber-500 text-white'
                : 'bg-[#FCE5F4] text-[#765C89]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              onlineStatus === 'Online'
                ? 'bg-emerald-300'
                : onlineStatus === 'Busy'
                  ? 'bg-amber-200 animate-pulse'
                  : 'bg-[#765C89]/50'
            }`}
          />
          {onlineStatus}
        </button>
        <button
          type="button"
          onClick={() => navigate('F53')}
          className="relative p-2 rounded-full hover:bg-[#FCE5F4] text-[#301050] cursor-pointer transition"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifs > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F10082] text-white text-[10px] font-bold flex items-center justify-center">
              {unreadNotifs}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};

export const OnboardingBrandHeader: React.FC = () => {
  return (
    <header className="shrink-0 z-30 flex items-center justify-between px-4 py-2.5 bg-white/85 backdrop-blur-md border-b border-[#F2DCF6]">
      <JodLogo
        variant="horizontal"
        className="h-9 w-auto drop-shadow-[0_2px_6px_rgba(241,0,130,0.22)]"
      />
    </header>
  );
};

export const MobileShell: React.FC<{
  children: React.ReactNode;
  dark?: boolean;
  bottomNav?: React.ReactNode;
}> = ({ children, dark = false, bottomNav }) => {
  const { screenId } = useJod();
  const showFixedBrandBar = !dark && (screenId.startsWith('M') || screenId.startsWith('F') || screenId.startsWith('O'));

  return (
    <div className="h-full w-full flex items-center justify-center jod-studio-bg px-0 sm:px-4 sm:py-4 overflow-hidden">
      <div
        className={`w-full max-w-[440px] h-full sm:max-h-[860px] flex flex-col relative overflow-hidden sm:rounded-3xl sm:border sm:border-[#EED9F0] sm:shadow-[0_14px_45px_rgba(48,16,80,0.08)] ${
          dark ? 'jod-dark-gradient text-white' : 'jod-studio-bg text-[#301050]'
        }`}
      >
        {showFixedBrandBar && (
          screenId.startsWith('M') ? (
            <MaleBrandHeader standalone />
          ) : screenId.startsWith('F') ? (
            <FemaleBrandHeader />
          ) : (
            <OnboardingBrandHeader />
          )
        )}
        <FixedBrandBarContext.Provider value={showFixedBrandBar}>
          <div className={`flex-1 min-h-0 flex flex-col overflow-y-auto ${bottomNav ? 'pb-24' : ''}`}>{children}</div>
        </FixedBrandBarContext.Provider>
        {bottomNav && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 pb-3">
            {bottomNav}
          </div>
        )}
      </div>
    </div>
  );
};

export const MaleBrandHeader: React.FC<{ standalone?: boolean }> = ({ standalone = false }) => {
  const hasFixedBrandBar = useContext(FixedBrandBarContext);
  const { db, maleUser, navigate } = useJod();
  const unreadNotifs = useMemo(
    () => (db?.notifications || []).filter((n) => n.userId === maleUser?.id && !n.read).length,
    [db, maleUser]
  );
  const coinBalance = maleUser ? Math.floor((maleUser.purchasedCoins || 0) + (maleUser.bonusCoins || 0)) : 0;

  if (!standalone && hasFixedBrandBar) return null;

  return (
    <header className="shrink-0 z-30 flex items-center justify-between px-4 py-2.5 bg-white/85 backdrop-blur-md border-b border-[#F2DCF6]">
      <button
        type="button"
        onClick={() => navigate('M01')}
        className="shrink-0 flex items-center cursor-pointer"
        aria-label="JOD Home"
      >
        <JodLogo
          variant="horizontal"
          className="h-10 w-auto drop-shadow-[0_2px_6px_rgba(241,0,130,0.22)]"
        />
      </button>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate('M03')}
          className="p-2 rounded-full hover:bg-[#FCE5F4] text-[#301050] cursor-pointer transition"
          aria-label="Search profiles"
        >
          <Search className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => navigate('M39')}
          className="flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-full bg-gradient-to-r from-[#FFF0FA] to-[#FCE2F4] border border-[#F3CBE7] shadow-xs cursor-pointer hover:brightness-98 transition"
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 border border-amber-200 flex items-center justify-center shadow-xs">
            <span className="w-2.5 h-2.5 rounded-full border border-amber-600/40 bg-amber-300/60" />
          </span>
          <span className="text-xs font-extrabold text-[#301050] tabular-nums">
            {coinBalance.toLocaleString('en-IN')}
          </span>
          <span
            onClick={(e) => {
              e.stopPropagation();
              navigate('M40');
            }}
            className="w-5 h-5 rounded-full jod-gradient text-white flex items-center justify-center shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        </button>
        <button
          type="button"
          onClick={() => navigate('M49')}
          className="relative p-2 rounded-full hover:bg-[#FCE5F4] text-[#301050] cursor-pointer transition"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifs > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#F10082]" />
          )}
        </button>
      </div>
    </header>
  );
};

export const MobileHeader: React.FC<{
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  brandMode?: 'male' | 'female' | 'onboarding';
  coinBalance?: number;
  onlineStatus?: string;
  unreadCount?: number;
  onBellClick?: () => void;
  onCoinClick?: () => void;
  onStatusClick?: () => void;
}> = ({
  title,
  showBack = true,
  onBack,
  rightSlot,
  brandMode,
  coinBalance,
  onlineStatus,
  unreadCount = 0,
  onBellClick,
  onCoinClick,
  onStatusClick,
}) => {
  const { goBack } = useJod();
  const hasFixedBrandBar = useContext(FixedBrandBarContext);

  if (brandMode) {
    if (hasFixedBrandBar) return null;
    return (
      <header className="sticky top-0 z-20 shrink-0 flex items-center justify-between px-4 py-2.5 bg-white/75 backdrop-blur-md">
        <JodLogo
          variant="horizontal"
          className="h-10 w-auto drop-shadow-[0_2px_6px_rgba(241,0,130,0.22)]"
        />
        <div className="flex items-center gap-2.5">
          {brandMode === 'male' && typeof coinBalance === 'number' && (
            <button
              type="button"
              onClick={onCoinClick}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FCE5F4] border border-[#EED9F0] text-[#7200D7] font-bold text-xs tabular-nums hover:bg-[#f9d5ee] transition cursor-pointer"
            >
              <span className="w-4 h-4 rounded-full bg-amber-400 text-[#301050] font-extrabold text-[10px] flex items-center justify-center">
                S
              </span>
              {coinBalance.toLocaleString('en-IN')} coins
            </button>
          )}
          {brandMode === 'female' && onlineStatus && (
            <button
              type="button"
              onClick={onStatusClick}
              className={`px-3.5 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs ${
                onlineStatus === 'Online'
                  ? 'bg-[#15994E] text-white'
                  : onlineStatus === 'Busy'
                    ? 'bg-amber-500 text-white'
                    : 'bg-[#FCE5F4] text-[#765C89]'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${onlineStatus === 'Online' ? 'bg-emerald-300' : onlineStatus === 'Busy' ? 'bg-amber-200 animate-pulse' : 'bg-[#765C89]/50'}`} />
              {onlineStatus}
            </button>
          )}
          {onBellClick && (
            <button
              type="button"
              onClick={onBellClick}
              className="relative p-1.5 rounded-full hover:bg-[#FCE5F4] text-[#301050] transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#F10082] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
          )}
          {rightSlot}
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-20 shrink-0 flex items-center justify-between px-4 py-3 bg-white/80 backdrop-blur-md border-b border-[#F2DCF6] shadow-[0_4px_16px_rgba(114,0,215,0.05)]">
      <div className="flex items-center gap-2.5 min-w-0">
        {showBack && (
          <button
            type="button"
            onClick={onBack || goBack}
            className="w-8 h-8 -ml-1 rounded-full bg-[#FCE5F4]/85 hover:bg-[#FCE5F4] text-[#D400A5] flex items-center justify-center shadow-xs transition cursor-pointer shrink-0"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4.5 h-4.5" />
          </button>
        )}
        <h1 className="font-display font-extrabold text-[17px] text-[#250842] truncate">{title}</h1>
      </div>
      {rightSlot && (
        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
        </div>
      )}
    </header>
  );
};

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { fullWidth?: boolean }
> = ({ children, className = '', fullWidth = true, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`jod-gradient text-white font-semibold text-sm rounded-2xl px-5 py-3.5 shadow-[0_8px_22px_rgba(241,0,130,0.28),inset_0_1px_1px_rgba(255,255,255,0.45)] hover:brightness-105 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
  >
    {children}
  </button>
);

export const OutlineButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { fullWidth?: boolean }
> = ({ children, className = '', fullWidth = true, ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`bg-gradient-to-b from-white to-[#FFF7FC] text-[#F10082] font-semibold text-sm rounded-2xl px-5 py-3.5 border border-[#F0D5EB] shadow-[0_3px_10px_rgba(48,16,80,0.04)] hover:border-[#F10082]/50 hover:bg-[#FCE5F4]/60 active:scale-[0.98] transition disabled:opacity-50 cursor-pointer ${
      fullWidth ? 'w-full' : ''
    } ${className}`}
  >
    {children}
  </button>
);

export const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
}> = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`w-12 h-7 rounded-full p-1 transition-all flex items-center cursor-pointer disabled:opacity-50 ${
      checked
        ? 'jod-gradient justify-end shadow-[0_3px_10px_rgba(241,0,130,0.3)]'
        : 'bg-[#D7B6EF]/70 justify-start'
    }`}
  >
    <span className="w-5 h-5 rounded-full bg-white shadow-sm block" />
  </button>
);

export const CardRow: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  badge?: string;
  rightSlot?: React.ReactNode;
  onClick?: () => void;
  showChevron?: boolean;
  className?: string;
}> = ({ title, subtitle, icon, badge, rightSlot, onClick, showChevron = true, className = '' }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left jod-gloss-card border border-[#EED9F0] rounded-[18px] px-3.5 py-3 flex items-center justify-between gap-3 transition ${
        onClick
          ? 'hover:border-[#F10082]/45 hover:shadow-[0_8px_20px_rgba(241,0,130,0.1)] active:scale-[0.99] cursor-pointer'
          : ''
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-10 h-10 rounded-[13px] bg-gradient-to-br from-[#FF1B8D] via-[#D400A5] to-[#7200D7] text-white flex items-center justify-center shrink-0 font-bold text-sm overflow-hidden shadow-[0_4px_10px_rgba(212,0,165,0.22)]">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="font-display font-bold text-[14px] text-[#250842] truncate">{title}</div>
          {subtitle && <div className="text-[11.5px] text-[#6B5082] mt-0.5 truncate">{subtitle}</div>}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {badge && (
          <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FFE5F3] to-[#F3E8FF] border border-[#F2C6E8] text-[#D400A5] text-[11px] font-bold">
            {badge}
          </span>
        )}
        {rightSlot}
        {onClick && showChevron && <ChevronRight className="w-4 h-4 text-[#5E3A73]" />}
      </div>
    </Tag>
  );
};

export const KeyValueRow: React.FC<{
  label: string;
  value: React.ReactNode;
  highlight?: boolean;
}> = ({ label, value, highlight = false }) => (
  <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
    <span className="font-bold text-sm text-[#301050]">{label}</span>
    <span
      className={`text-sm tabular-nums text-right ${
        highlight ? 'font-bold text-[#F10082]' : 'text-[#765C89] font-medium'
      }`}
    >
      {value}
    </span>
  </div>
);

export const StatusCircle: React.FC<{ variant: 'success' | 'danger' | 'pending' }> = ({ variant }) => {
  if (variant === 'success') {
    return (
      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#D1FAE5] to-[#A7F3D0] border-4 border-white text-[#117349] flex items-center justify-center mx-auto my-4 shadow-[0_12px_28px_rgba(17,115,73,0.22)]">
        <Check className="w-10 h-10 stroke-[2.8]" />
      </div>
    );
  }
  if (variant === 'danger') {
    return (
      <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#FFE4F2] to-[#FBCFE8] border-4 border-white text-[#F10082] flex items-center justify-center mx-auto my-4 shadow-[0_12px_28px_rgba(241,0,130,0.22)]">
        <X className="w-10 h-10 stroke-[2.8]" />
      </div>
    );
  }
  return (
    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#F3E8FF] to-[#FCE5F4] border-4 border-white text-[#7200D7] flex items-center justify-center mx-auto my-4 shadow-[0_12px_28px_rgba(114,0,215,0.2)] animate-pulse">
      <Search className="w-10 h-10 stroke-[2.5]" />
    </div>
  );
};

export const FormInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label: string; helper?: string }
> = ({ label, helper, className = '', onChange, ...rest }) => {
  const isStrictMobileField =
    rest.type === 'tel' || (/\b(mobile|phone)\b/i.test(label) && !/email/i.test(label));
  const isPasswordField = rest.type === 'password';
  const [showPassword, setShowPassword] = useState(false);

  return (
    <label className="block">
      <span className="block text-xs font-bold text-[#301050] mb-1.5">{label}</span>
      <div className="relative">
        <input
          {...rest}
          {...(isStrictMobileField
            ? {
                type: 'tel',
                inputMode: 'numeric',
                maxLength: 10,
              }
            : isPasswordField
              ? {
                  type: showPassword ? 'text' : 'password',
                }
              : {})}
          onChange={(e) => {
            if (isStrictMobileField) {
              e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
            }
            onChange?.(e);
          }}
          className={`w-full bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 ${isPasswordField ? 'pr-11' : ''} text-sm text-[#301050] placeholder:text-[#765C89]/70 shadow-[0_2px_8px_rgba(48,16,80,0.03)] focus:outline-none focus:border-[#F10082] focus:ring-2 focus:ring-[#F10082]/15 transition ${className}`}
        />
        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#765C89] hover:text-[#301050] cursor-pointer"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {helper && <span className="block text-[11px] text-[#765C89] mt-1">{helper}</span>}
    </label>
  );
};

export const SelectInput: React.FC<
  React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[] }
> = ({ label, options, className = '', ...rest }) => (
  <label className="block">
    <span className="block text-xs font-bold text-[#301050] mb-1.5">{label}</span>
    <select
      {...rest}
      className={`w-full bg-white border border-[#EED9F0] rounded-2xl px-4 py-3 text-sm text-[#301050] focus:outline-none focus:border-[#F10082] transition ${className}`}
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </label>
);

export const GiftIcon: React.FC<{ icon: string; className?: string }> = ({ icon, className = 'w-6 h-6' }) => {
  switch (icon) {
    case 'rose':
      return <Flower2 className={`${className} text-[#F10082]`} />;
    case 'heart':
      return <Heart className={`${className} text-rose-500`} />;
    case 'teddy':
      return <Gift className={`${className} text-[#F10082]`} />;
    case 'diamond':
      return <Diamond className={`${className} text-amber-500`} />;
    case 'crown':
      return <Crown className={`${className} text-[#7200D7]`} />;
    default:
      return <Star className={`${className} text-amber-500`} />;
  }
};

export const MaleBottomNav: React.FC<{ active: 'home' | 'discover' | 'live' | 'chats' | 'account' }> = ({
  active,
}) => {
  const { navigate, db, maleUser } = useJod();
  const unread = useMemo(() => {
    if (!db || !maleUser) return 0;
    return db.conversations
      .filter((c) => c.maleId === maleUser.id)
      .reduce((sum, c) => sum + c.unreadMale, 0);
  }, [db, maleUser]);

  const items = [
    { key: 'home', label: 'Home', screen: 'M01', icon: Home },
    { key: 'discover', label: 'Discover', screen: 'M02', icon: Compass },
    { key: 'live', label: 'Live', screen: 'M27', icon: Radio },
    { key: 'chats', label: 'Chats', screen: 'M14', icon: MessageCircle, badge: unread },
    { key: 'account', label: 'Account', screen: 'M48', icon: User },
  ] as const;

  return (
    <nav className="pointer-events-auto w-full rounded-3xl bg-white/95 backdrop-blur-md border border-[#F0DDF4] shadow-[0_10px_30px_rgba(48,16,80,0.14)] px-2 pt-1.5 pb-2 grid grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.screen)}
            className="flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer relative"
          >
            <div
              className={`w-10 h-7 rounded-xl flex items-center justify-center relative transition ${
                isActive ? 'text-[#F10082]' : 'text-[#301050]/80'
              }`}
            >
              {(item.key as string) === 'discover' && isActive ? (
                <span className="w-6 h-6 rounded-full bg-[#F10082] text-white flex items-center justify-center shadow-[0_2px_8px_rgba(241,0,130,0.35)]">
                  <Compass className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              ) : (
                <Icon
                  className={`w-5 h-5 ${
                    isActive
                      ? item.key === 'home' || item.key === 'account' || (item.key as string) === 'chats'
                        ? 'fill-[#F10082] stroke-[#F10082] stroke-[2]'
                        : 'text-[#F10082] stroke-[2.3]'
                      : 'stroke-[1.9]'
                  }`}
                />
              )}
              {'badge' in item && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F10082] text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                  {item.badge}
                </span>
              )}
            </div>
            <span className={`text-[11px] font-semibold ${isActive ? 'text-[#F10082] font-bold' : 'text-[#301050]/80'}`}>
              {item.label}
            </span>
            {isActive && <span className="w-8 h-[2.5px] rounded-full bg-[#F10082] mt-0.5" />}
          </button>
        );
      })}
    </nav>
  );
};

export const FemaleBottomNav: React.FC<{ active: 'home' | 'requests' | 'live' | 'earnings' | 'account' }> = ({
  active,
}) => {
  const { navigate, db, femaleUser } = useJod();
  const pendingCount = useMemo(() => {
    if (!db || !femaleUser) return 0;
    return db.requests.filter((r) => r.femaleId === femaleUser.id && r.status === 'Pending').length;
  }, [db, femaleUser]);

  const items = [
    { key: 'home', label: 'Home', screen: 'F01', icon: Home },
    { key: 'requests', label: 'Requests', screen: 'F03', icon: Phone, badge: pendingCount },
    { key: 'live', label: 'Live', screen: 'F16', icon: Radio },
    { key: 'earnings', label: 'Earnings', screen: 'F33', icon: Wallet },
    { key: 'account', label: 'Account', screen: 'F49', icon: User },
  ] as const;

  return (
    <nav className="pointer-events-auto w-full rounded-3xl bg-white/95 backdrop-blur-md border border-[#F0DDF4] shadow-[0_10px_30px_rgba(48,16,80,0.14)] px-2 pt-1.5 pb-2 grid grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => navigate(item.screen)}
            className="flex flex-col items-center justify-center gap-0.5 py-1 cursor-pointer relative"
          >
            <div
              className={`w-10 h-7 rounded-xl flex items-center justify-center relative transition ${
                isActive ? 'text-[#F10082]' : 'text-[#301050]/80'
              }`}
            >
              {(item.key as string) === 'discover' && isActive ? (
                <span className="w-6 h-6 rounded-full bg-[#F10082] text-white flex items-center justify-center shadow-[0_2px_8px_rgba(241,0,130,0.35)]">
                  <Compass className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              ) : (
                <Icon
                  className={`w-5 h-5 ${
                    isActive
                      ? item.key === 'home' || item.key === 'account' || (item.key as string) === 'chats'
                        ? 'fill-[#F10082] stroke-[#F10082] stroke-[2]'
                        : 'text-[#F10082] stroke-[2.3]'
                      : 'stroke-[1.9]'
                  }`}
                />
              )}
              {'badge' in item && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#F10082] text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs">
                  {item.badge}
                </span>
              )}
            </div>
            <span className={`text-[11px] font-semibold ${isActive ? 'text-[#F10082] font-bold' : 'text-[#301050]/80'}`}>
              {item.label}
            </span>
            {isActive && <span className="w-8 h-[2.5px] rounded-full bg-[#F10082] mt-0.5" />}
          </button>
        );
      })}
    </nav>
  );
};

export const WeeklyBarChart: React.FC<{
  values?: number[];
  labels?: string[];
  height?: number;
  selectedIndex?: number;
  onSelectIndex?: (idx: number) => void;
}> = ({
  values = [0, 0, 0, 0, 0, 0, 0],
  labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'],
  height = 88,
  selectedIndex,
  onSelectIndex,
}) => {
  const [internalIdx, setInternalIdx] = React.useState(values.length - 1);
  const activeIdx = selectedIndex ?? internalIdx;
  const max = Math.max(...values, 1);

  return (
    <div className="flex items-end justify-between gap-2 pt-6" style={{ height: height + 50 }}>
      {values.map((v, i) => {
        const isSelected = activeIdx === i;
        return (
          <button
            key={i}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setInternalIdx(i);
              onSelectIndex?.(i);
            }}
            className="flex-1 flex flex-col items-center gap-1.5 cursor-pointer group focus:outline-none"
          >
            <div className="w-full flex flex-col justify-end items-center relative" style={{ height }}>
              {isSelected && (
                <span className="mb-1 px-1.5 py-0.5 rounded-full bg-[#301050] text-white text-[10px] font-extrabold tabular-nums whitespace-nowrap shadow-xs">
                  ₹{Math.round(v).toLocaleString('en-IN')}
                </span>
              )}
              <div
                className={`w-full max-w-[22px] rounded-t-lg rounded-b-sm transition-all ${
                  isSelected
                    ? 'jod-gradient shadow-[0_4px_12px_rgba(241,0,130,0.4)] scale-x-105'
                    : 'jod-gradient-vertical opacity-70 group-hover:opacity-100'
                }`}
                style={{ height: `${v > 0 ? Math.max(16, Math.round((v / max) * 82)) : 10}%` }}
              />
            </div>
            <span
              className={`text-[11px] tabular-nums ${
                isSelected ? 'font-extrabold text-[#F10082]' : 'font-medium text-[#765C89]'
              }`}
            >
              {labels[i]}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export function formatNotificationTime(
  n: { id: string; title: string; timeLabel?: string; createdAtMs?: number; liveId?: string },
  liveStreams: Array<{ id: string; status: string; durationSeconds: number }> = []
): string {
  const idParts = (n.id || '').split('-');
  const parsedIdMs = Number(idParts[1]);
  const tsMs = n.createdAtMs || (Number.isFinite(parsedIdMs) && parsedIdMs > 1_000_000_000_000 ? parsedIdMs : 0);
  const exactTime = tsMs
    ? new Date(tsMs).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : n.timeLabel && n.timeLabel !== 'Just now'
      ? n.timeLabel
      : 'Earlier';
  const ageSec = tsMs ? Math.max(0, Math.floor((Date.now() - tsMs) / 1000)) : 9999;

  if (n.liveId || n.title.includes('is LIVE now!')) {
    const live = n.liveId ? liveStreams.find((l) => l.id === n.liveId) : undefined;
    if (live?.status === 'Live') {
      const mins = Math.floor((live.durationSeconds || 0) / 60);
      return mins < 1
        ? `Live • Just now (${exactTime})`
        : `Live ${mins}m • Started live at ${exactTime}`;
    }
    if (live?.status === 'Ended') {
      return `Stream ended • Started live at ${exactTime}`;
    }
    return `Started live at ${exactTime}`;
  }

  if (n.title === 'Creator available now') {
    return ageSec < 60 ? `Just now (${exactTime})` : `Available at ${exactTime}`;
  }

  if (ageSec < 60) {
    return `Just now (${exactTime})`;
  }
  return n.timeLabel && n.timeLabel !== 'Just now' ? n.timeLabel : exactTime;
}

export const ToastStack: React.FC = () => {
  const { toasts } = useJod();
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold text-white pointer-events-auto ${
            t.tone === 'success'
              ? 'bg-[#117349]'
              : t.tone === 'error'
              ? 'bg-rose-600'
              : 'bg-[#301050]'
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
};

export const PolicyModal: React.FC<{ policy: PolicyDocument | null; onClose: () => void }> = ({
  policy,
  onClose,
}) => {
  if (!policy) return null;
  return (
    <div className="fixed inset-0 z-50 bg-[#301050]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-[#EED9F0] rounded-3xl max-w-lg w-full p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#F10082]">
              JOD Policy • {policy.status}
            </span>
            <h2 className="font-display font-bold text-xl text-[#301050] mt-0.5">{policy.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-[#FCE5F4] text-[#F10082] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm leading-relaxed text-[#301050]/90 bg-[#FFF5FC] border border-[#EED9F0] rounded-2xl p-4">
          {policy.content}
        </p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-[#765C89]">Last updated: {policy.updatedAt}</span>
          <PrimaryButton fullWidth={false} onClick={onClose} className="px-6 py-2.5">
            Close
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
};

// ============== WEB ADMIN CONSOLE SHARED LAYOUT & TABLE ==============

export type AdminSection =
  | 'Overview'
  | 'Users'
  | 'Pricing'
  | 'Communication'
  | 'Live & Groups'
  | 'Gifts & Rewards'
  | 'Finance'
  | 'Safety'
  | 'Marketing'
  | 'Reports'
  | 'Settings';

export const ADMIN_PERMISSION_SECTIONS: Array<{
  section: 'User Management' | 'Service Management' | 'Finance Management' | 'Platform Management';
  pages: string[];
}> = [
  {
    section: 'User Management',
    pages: ['All Users', 'Male Profiles', 'Female Profiles', 'Profile Verifications'],
  },
  {
    section: 'Service Management',
    pages: ['Audio Calls', 'Video Calls', 'Chats', 'Live Streaming', 'Random Connect', 'Groups & Community', 'Virtual Gifts'],
  },
  {
    section: 'Finance Management',
    pages: ['Wallet Management', 'Revenue Management', 'Female Earnings', 'Withdrawal Requests', 'Pricing & Commission', 'Recharge Packages', 'Transactions'],
  },
  {
    section: 'Platform Management',
    pages: ['Banners & Offers', 'Notifications', 'Reports & Complaints', 'Customer Support', 'Download Reports', 'Staff Management', 'Settings'],
  },
];

export const ADMIN_SCREEN_TO_PERMISSION: Record<string, string> = {
  A04: 'Male Profiles',
  A05: 'Male Profiles',
  A06: 'Female Profiles',
  A07: 'Female Profiles',
  A08: 'Profile Verifications',
  A09: 'Profile Verifications',
  A10: 'Female Profiles',
  A11: 'Female Profiles',
  A12: 'Female Profiles',
  A13: 'Pricing & Commission',
  A14: 'Pricing & Commission',
  A15: 'Pricing & Commission',
  A16: 'Pricing & Commission',
  A17: 'Recharge Packages',
  A18: 'Recharge Packages',
  A19: 'Chats',
  A20: 'Chats',
  A21: 'Audio Calls',
  A22: 'Video Calls',
  A23: 'Video Calls',
  A24: 'Random Connect',
  A25: 'Random Connect',
  A26: 'Live Streaming',
  A27: 'Live Streaming',
  A28: 'Live Streaming',
  A29: 'Groups & Community',
  A30: 'Groups & Community',
  A31: 'Groups & Community',
  A32: 'Virtual Gifts',
  A33: 'Virtual Gifts',
  A34: 'Virtual Gifts',
  A35: 'Virtual Gifts',
  A36: 'Banners & Offers',
  A37: 'Banners & Offers',
  A38: 'Banners & Offers',
  A39: 'Banners & Offers',
  A40: 'Female Earnings',
  A41: 'Female Earnings',
  A42: 'Female Earnings',
  A43: 'Withdrawal Requests',
  A44: 'Withdrawal Requests',
  A45: 'Withdrawal Requests',
  A46: 'Withdrawal Requests',
  A47: 'Revenue Management',
  A48: 'Transactions',
  A49: 'Transactions',
  A50: 'Transactions',
  A51: 'Wallet Management',
  A52: 'Wallet Management',
  A53: 'Wallet Management',
  A54: 'Wallet Management',
  A55: 'Transactions',
  A56: 'Transactions',
  A57: 'Reports & Complaints',
  A58: 'Reports & Complaints',
  A59: 'Customer Support',
  A60: 'Customer Support',
  A61: 'Banners & Offers',
  A62: 'Banners & Offers',
  A63: 'Notifications',
  A64: 'Notifications',
  A65: 'Download Reports',
  A66: 'Staff Management',
  A67: 'Staff Management',
  A68: 'Staff Management',
  A69: 'Staff Management',
  A70: 'Settings',
  A71: 'Settings',
  A72: 'Settings',
  A73: 'Settings',
  A74: 'Settings',
  A75: 'Settings',
  A76: 'All Users',
  A77: 'Staff Management',
};

export function canStaffAccessScreen(adminUser: any, screen: string): boolean {
  if (!adminUser || adminUser.adminRole === 'Super admin') return true;
  if (screen === 'A01' || screen === 'A02') return true;
  const allowed: string[] = Array.isArray(adminUser.allowedPages) ? adminUser.allowedPages : [];
  if (screen === 'A03') return allowed.length === 0 || allowed.includes('Dashboard') || allowed.length > 0;
  const perm = ADMIN_SCREEN_TO_PERMISSION[screen];
  if (!perm) return false;
  return allowed.includes(perm);
}

export function getFirstAllowedAdminScreen(adminUser: any): string {
  if (!adminUser || adminUser.adminRole === 'Super admin') return 'A03';
  const allowed: string[] = Array.isArray(adminUser.allowedPages) ? adminUser.allowedPages : [];
  for (const label of allowed) {
    const entry = Object.entries(ADMIN_SCREEN_TO_PERMISSION).find(([, perm]) => perm === label);
    if (entry) return entry[0];
  }
  return 'A03';
}

const ADMIN_NAV_GROUPS: Array<{
  group: string;
  items: Array<{ label: string; section: AdminSection; screen: string; icon: React.ComponentType<any> }>;
}> = [
  {
    group: 'Overview',
    items: [
      { label: 'Dashboard', section: 'Overview', screen: 'A03', icon: LayoutDashboard },
    ],
  },
  {
    group: 'User Management',
    items: [
      { label: 'All Users', section: 'Users', screen: 'A76', icon: Users },
      { label: 'Male Profiles', section: 'Users', screen: 'A04', icon: Users },
      { label: 'Female Profiles', section: 'Users', screen: 'A06', icon: Users },
      { label: 'Profile Verifications', section: 'Users', screen: 'A08', icon: ShieldCheck },
    ],
  },
  {
    group: 'Service Management',
    items: [
      { label: 'Audio Calls', section: 'Communication', screen: 'A21', icon: MessageCircle },
      { label: 'Video Calls', section: 'Communication', screen: 'A22', icon: MessageCircle },
      { label: 'Chats', section: 'Communication', screen: 'A19', icon: MessageCircle },
      { label: 'Live Streaming', section: 'Live & Groups', screen: 'A26', icon: Radio },
      { label: 'Random Connect', section: 'Communication', screen: 'A24', icon: Sliders },
      { label: 'Groups & Community', section: 'Live & Groups', screen: 'A29', icon: Users },
      { label: 'Virtual Gifts', section: 'Gifts & Rewards', screen: 'A32', icon: Gift },
    ],
  },
  {
    group: 'Finance Management',
    items: [
      { label: 'Wallet Management', section: 'Finance', screen: 'A51', icon: Wallet },
      { label: 'Revenue Management', section: 'Finance', screen: 'A47', icon: Wallet },
      { label: 'Female Earnings', section: 'Finance', screen: 'A40', icon: Wallet },
      { label: 'Withdrawal Requests', section: 'Finance', screen: 'A43', icon: Wallet },
      { label: 'Pricing & Commission', section: 'Pricing', screen: 'A13', icon: Sliders },
      { label: 'Recharge Packages', section: 'Pricing', screen: 'A17', icon: Wallet },
      { label: 'Transactions', section: 'Finance', screen: 'A48', icon: Wallet },
    ],
  },
  {
    group: 'Platform Management',
    items: [
      { label: 'Banners & Offers', section: 'Marketing', screen: 'A61', icon: Megaphone },
      { label: 'Notifications', section: 'Marketing', screen: 'A63', icon: Bell },
      { label: 'Reports & Complaints', section: 'Safety', screen: 'A57', icon: ShieldCheck },
      { label: 'Customer Support', section: 'Safety', screen: 'A59', icon: ShieldCheck },
      { label: 'Download Reports', section: 'Reports', screen: 'A65', icon: FileBarChart },
      { label: 'Staff Management', section: 'Settings', screen: 'A66', icon: Settings },
      { label: 'Settings', section: 'Settings', screen: 'A70', icon: Settings },
    ],
  },
];

export const AdminLayout: React.FC<{
  section: AdminSection;
  title: string;
  subtitle: string;
  subLinks?: Array<{ label: string; screen: string }>;
  primaryAction?: { label: string; onClick: () => void };
  hidePageHeader?: boolean;
  children: React.ReactNode;
}> = ({ section, title, subtitle, subLinks, primaryAction, hidePageHeader = false, children }) => {
  const { navigate, adminUser, setPortalAuth, notify, screenId } = useJod();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarContent = (onClose?: () => void) => (
    <>
      <div>
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 bg-white/10 rounded-2xl px-3 py-2 flex items-center justify-center">
            <JodLogo variant="horizontal" className="h-8 w-auto" onDark />
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin menu"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <nav className="space-y-4">
          {ADMIN_NAV_GROUPS.map((grp) => {
            const isStaff = Boolean(adminUser && adminUser.adminRole !== 'Super admin');
            const allowed: string[] = ((adminUser as any)?.allowedPages as string[] | undefined) || [];
            const visibleItems = isStaff
              ? grp.items.filter((item) => item.screen === 'A03' || allowed.includes(item.label))
              : grp.items;
            if (visibleItems.length === 0) return null;
            return (
              <div key={grp.group}>
                <div className="text-[10px] font-bold tracking-[0.14em] text-[#D7B6EF]/80 uppercase px-2 mb-1.5">
                  {grp.group}
                </div>
                <div className="space-y-0.5">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = screenId === item.screen;
                    return (
                      <button
                        key={`${grp.group}-${item.label}`}
                        type="button"
                        onClick={() => {
                          navigate(item.screen);
                          onClose?.();
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition cursor-pointer ${
                          isActive
                            ? 'jod-gradient text-white font-semibold shadow-md'
                            : 'text-[#EED9F0]/85 hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 mt-auto border-t border-white/15 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-white text-[#7200D7] font-bold text-sm flex items-center justify-center shrink-0">
            {(adminUser?.displayName || 'A')[0]}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold truncate">{adminUser?.displayName || 'Super Admin'}</div>
            <button
              type="button"
              onClick={() => {
                setPortalAuth('admin', null, null);
                notify('Signed out of Admin Console', 'info');
                navigate('A01');
                onClose?.();
              }}
              className="text-[11px] text-[#D7B6EF] hover:text-white cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="h-full w-full flex jod-studio-bg text-[#250842] overflow-hidden">
      {/* Desktop Deep Royal-Violet Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-gradient-to-b from-[#1E0838] via-[#280B4A] to-[#1A0630] text-white flex-col justify-between p-4 h-full overflow-y-auto shadow-[4px_0_24px_rgba(30,8,56,0.2)]">
        {sidebarContent()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#1B0731]/60 backdrop-blur-xs flex"
          onClick={() => setMobileNavOpen(false)}
        >
          <aside
            className="w-64 max-w-[82vw] bg-gradient-to-b from-[#1E0838] via-[#280B4A] to-[#1A0630] text-white flex flex-col p-4 h-full overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 h-full overflow-hidden flex flex-col">
        <header className="shrink-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#F0DCF5] px-4 sm:px-6 py-3 sm:py-3.5 flex items-center justify-between gap-2 shadow-[0_4px_18px_rgba(114,0,215,0.06)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-1 rounded-xl bg-[#FAF1FC] border border-[#EED9F0] text-[#250842] hover:bg-[#FCE5F4] shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs font-semibold text-[#765C89] truncate">
              {section} <span className="mx-1.5">/</span> <span className="text-[#250842] font-bold">{title}</span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-extrabold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {canStaffAccessScreen(adminUser, 'A04') && (
              <button
                type="button"
                onClick={() => navigate('A04')}
                className="w-9 h-9 rounded-full bg-[#FAF1FC] border border-[#EED9F0] hover:border-[#F10082] text-[#250842] flex items-center justify-center cursor-pointer transition"
                title="Search users"
              >
                <Search className="w-4 h-4" />
              </button>
            )}
            {canStaffAccessScreen(adminUser, 'A59') && (
              <button
                type="button"
                onClick={() => navigate('A59')}
                className="w-9 h-9 rounded-full bg-[#FAF1FC] border border-[#EED9F0] hover:border-[#F10082] text-[#250842] flex items-center justify-center cursor-pointer transition"
                title="Support queue"
              >
                <Bell className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 rounded-full jod-gradient text-white font-extrabold text-xs flex items-center justify-center shadow-sm">
              {(adminUser?.displayName || 'A')[0]}
            </div>
          </div>
        </header>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="p-3 sm:p-6 max-w-6xl w-full mx-auto">
          {!canStaffAccessScreen(adminUser, screenId) ? (
            <div className="jod-gloss-card border border-[#EED9F0] rounded-3xl p-8 text-center space-y-3 max-w-md mx-auto mt-8">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h2 className="font-display font-bold text-lg text-[#250842]">Access Restricted</h2>
              <p className="text-xs text-[#6B5082]">
                You do not have permission to view this page. Contact your Super Admin to request access.
              </p>
              <button
                type="button"
                onClick={() => navigate(getFirstAllowedAdminScreen(adminUser))}
                className="px-5 py-2.5 rounded-full jod-gradient text-white text-xs font-bold cursor-pointer"
              >
                Go to Allowed Page
              </button>
            </div>
          ) : (
            <>
              {subLinks && subLinks.filter((lnk) => canStaffAccessScreen(adminUser, lnk.screen)).length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-bold">
                  {subLinks
                    .filter((lnk) => canStaffAccessScreen(adminUser, lnk.screen))
                    .map((lnk) => {
                      const active = screenId === lnk.screen;
                      return (
                        <button
                          key={lnk.screen}
                          type="button"
                          onClick={() => navigate(lnk.screen)}
                          className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_16px_rgba(255,0,132,0.28)]'
                              : 'bg-white border border-[#EED9F0] text-[#52356B] hover:bg-[#FFF5FA]'
                          }`}
                        >
                          {lnk.label}
                        </button>
                      );
                    })}
                </div>
              )}
              {children}
            </>
          )}
          </div>
        </div>

        {/* Fixed Attractive Admin Footer Bar */}
        <footer className="shrink-0 z-30 px-3 sm:px-6 pb-2.5 pt-1.5 bg-gradient-to-t from-[#FDECF7] via-[#FDECF7]/95 to-transparent">
          <nav
            aria-label="Admin quick navigation"
            className="max-w-3xl mx-auto rounded-[24px] bg-white/95 backdrop-blur-md border border-[#EED9F0] shadow-[0_-6px_26px_rgba(114,0,215,0.12)] px-2 py-1.5 flex items-center justify-around gap-1"
          >
            {[
              { label: 'Dashboard', screen: 'A03', icon: LayoutDashboard, match: ['A03'] },
              { label: 'Male', screen: 'A04', icon: Users, match: ['A04', 'A05'] },
              { label: 'Female', screen: 'A06', icon: Sparkles, match: ['A06', 'A07'] },
              { label: 'Verify', screen: 'A08', icon: ShieldCheck, match: ['A08', 'A09'] },
              { label: 'Withdrawals', screen: 'A43', icon: Wallet, match: ['A43', 'A44', 'A45', 'A46'] },
            ]
              .filter((tab) => canStaffAccessScreen(adminUser, tab.screen))
              .map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.match.includes(screenId);
              return (
                <button
                  key={tab.screen}
                  type="button"
                  onClick={() => navigate(tab.screen)}
                  className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#FF0084] to-[#7200D7] text-white shadow-[0_6px_14px_rgba(255,0,132,0.28)]'
                      : 'text-[#6B5082] hover:bg-[#FFF5FC] hover:text-[#250842]'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-0.5 shrink-0" />
                  <span className="text-[10px] sm:text-[11px] font-bold leading-tight truncate max-w-full">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </footer>
      </main>
    </div>
  );
};

export interface AdminColumn<T> {
  key: string;
  label: string;
  render: (row: T) => React.ReactNode;
}

export function AdminDataTable<T extends Record<string, any>>({
  rows,
  columns,
  searchPlaceholder = 'Search records by name or ID',
  statusExtractor,
  pageSize = 5,
}: {
  rows: T[];
  columns: AdminColumn<T>[];
  searchPlaceholder?: string;
  statusExtractor?: (row: T) => string;
  pageSize?: number;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All dates');
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(pageSize);

  const statuses = useMemo(() => {
    if (!statusExtractor) return [];
    const set = new Set<string>();
    rows.forEach((r) => {
      const s = statusExtractor(r);
      if (s) set.add(s);
    });
    return ['All', ...Array.from(set)];
  }, [rows, statusExtractor]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'All' && statusExtractor && statusExtractor(r) !== statusFilter) return false;
      if (!q) return true;
      return JSON.stringify(r).toLowerCase().includes(q);
    });
  }, [rows, query, statusFilter, statusExtractor]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * rowsPerPage;
  const slice = filtered.slice(startIdx, startIdx + rowsPerPage);

  return (
    <div className="jod-gloss-card border border-[#EED9F0] w-full rounded-[22px] sm:rounded-3xl p-3.5 sm:p-5 shadow-[0_8px_24px_rgba(48,16,80,0.06)]">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-3.5 sm:mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#7200D7] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={searchPlaceholder}
            className="w-full bg-[#FFF5FC] border border-[#EED9F0] rounded-2xl pl-10 pr-4 py-2.5 text-[13px] sm:text-sm text-[#250842] placeholder:text-[#765C89]/80 focus:outline-none focus:border-[#F10082] focus:ring-2 focus:ring-[#F10082]/15"
          />
        </div>
        {statuses.length > 1 && (
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs sm:text-[13px] font-bold border border-[#EED9F0] cursor-pointer"
          >
            {statuses.map((st) => (
              <option key={st} value={st}>
                {st === 'All' ? 'All statuses' : st}
              </option>
            ))}
          </select>
        )}
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3.5 py-2 rounded-full bg-[#FCE5F4] text-[#7200D7] text-xs sm:text-[13px] font-bold border border-[#EED9F0] cursor-pointer"
        >
          <option value="All dates">Date range</option>
          <option value="Today">Today</option>
          <option value="Last 7 days">Last 7 days</option>
          <option value="Last 30 days">Last 30 days</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E6CCF0] bg-white shadow-inner">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gradient-to-r from-[#FF0F80]/14 via-[#C600A8]/12 to-[#7200D7]/14 border-b border-[#E5C9E8] text-[#4A0D7A] text-[12.5px] sm:text-[13.5px] font-extrabold">
              {columns.map((c) => (
                <th key={c.key} className="px-3.5 py-3 sm:px-4 sm:py-3.5 whitespace-nowrap">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0DDF4] text-[13px] sm:text-[14px]">
            {slice.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-[#765C89] text-sm">
                  No matching records found.
                </td>
              </tr>
            ) : (
              slice.map((row, i) => (
                <tr key={row.id || i} className="even:bg-[#FFF9FD] hover:bg-[#FCE5F4]/45 transition">
                  {columns.map((c) => (
                    <td key={c.key} className="px-3.5 py-3 sm:px-4 sm:py-3.5 whitespace-nowrap text-[#250842] font-medium">
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 mt-4 pt-1 text-xs sm:text-[13px] text-[#6B5082] font-medium">
        <div className="flex items-center gap-2">
          <span>
            Showing {filtered.length === 0 ? 0 : startIdx + 1}–{Math.min(startIdx + slice.length, filtered.length)} of{' '}
            <strong className="text-[#250842]">{filtered.length}</strong>
          </span>
          <select
            value={rowsPerPage}
            onChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Rows per page"
            className="px-2.5 py-1 rounded-full bg-[#FAF1FC] border border-[#EED9F0] text-[#4A0D7A] text-xs font-bold cursor-pointer"
          >
            {[5, 8, 12, 20].map((n) => (
              <option key={n} value={n}>
                {n} / page
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-full bg-white border border-[#EED9F0] text-[#4A0D7A] font-bold text-xs disabled:opacity-40 hover:border-[#F10082] cursor-pointer transition"
          >
            Prev
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
            <button
              key={pNum}
              type="button"
              onClick={() => setPage(pNum)}
              className={`min-w-[30px] h-[30px] px-2 rounded-full font-bold text-xs cursor-pointer transition ${
                pNum === safePage
                  ? 'jod-gradient text-white shadow-sm'
                  : 'bg-white border border-[#EED9F0] text-[#4A0D7A] hover:border-[#F10082]'
              }`}
            >
              {pNum}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-full bg-white border border-[#EED9F0] text-[#4A0D7A] font-bold text-xs disabled:opacity-40 hover:border-[#F10082] cursor-pointer transition"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export const StatusText: React.FC<{ status: string }> = ({ status }) => {
  const s = status.toLowerCase();
  const color =
    s.includes('active') ||
    s.includes('verified') ||
    s.includes('approved') ||
    s.includes('paid') ||
    s.includes('settled') ||
    s.includes('online') ||
    s.includes('success') ||
    s.includes('completed') ||
    s.includes('credited') ||
    s.includes('live') ||
    s.includes('published') ||
    s.includes('full') ||
    s.includes('manage') ||
    s.includes('view')
      ? 'text-[#117349] font-bold'
      : s.includes('busy')
        ? 'text-amber-600 font-bold'
        : s.includes('reject') || s.includes('suspend') || s.includes('fail') || s.includes('block') || s.includes('removed')
          ? 'text-rose-600 font-bold'
          : 'text-[#765C89] font-semibold';
  return <span className={color}>{status}</span>;
};

export const SparkleBadge: React.FC<{ label: string }> = ({ label }) => (
  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FCE5F4] text-[#7200D7] text-[11px] font-bold">
    <Sparkles className="w-3 h-3" />
    {label}
  </span>
);
