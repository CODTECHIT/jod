import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, CheckCircle2, ChevronRight, Eye, EyeOff, Mic, Radio, RotateCcw, ShieldCheck, Square, Upload } from 'lucide-react';
import { useJod } from '../client/JodContext';
import { CityAutocompleteInput } from '../components/CityAutocompleteInput';
import { LanguagePickerGrid } from '../components/LanguagePickerGrid';
import { normalizeLanguageList } from '../shared/languages';
import {
  FormInput,
  JodLogo,
  MobileHeader,
  MobileShell,
  OutlineButton,
  PrimaryButton,
  SelectInput,
  StatusCircle,
} from '../components/ui';

export const OnboardingScreens: React.FC = () => {
  const {
    db,
    screenId,
    params,
    navigate,
    switchPortal,
    setPortalAuth,
    promoteOnboardingAuth,
    uploadMedia,
    api,
    notify,
    onboardingUser,
    femaleUser,
    getPortalToken,
    setActivePolicy,
    refreshState,
  } = useJod();

  // Shared onboarding form states
  const [selectedRole, setSelectedRole] = useState<'male' | 'female'>('female');
  const [identifier, setIdentifier] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [password, setPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [regName, setRegName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regLat, setRegLat] = useState<number | undefined>(undefined);
  const [regLng, setRegLng] = useState<number | undefined>(undefined);
  const [regLocationLabel, setRegLocationLabel] = useState<string | undefined>(undefined);
  const [regLangs, setRegLangs] = useState<string[]>([]);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [resendSec, setResendSec] = useState(28);
  const [resetOtp, setResetOtp] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showResetPass, setShowResetPass] = useState(false);
  const [userForgotStep, setUserForgotStep] = useState<'email' | 'code' | 'reset'>('email');
  const [forgotReturnScreen, setForgotReturnScreen] = useState<'O03' | 'O04'>('O03');
  const [consents, setConsents] = useState({ age18: false, tos: false, privacy: false, guidelines: false });
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [interests, setInterests] = useState('');
  const [regAvatarUrl, setRegAvatarUrl] = useState('');
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [selfieUrl, setSelfieUrl] = useState('');
  const [selfiePreviewUrl, setSelfiePreviewUrl] = useState('');
  const [idUploaded, setIdUploaded] = useState(false);
  const [idDocUrl, setIdDocUrl] = useState('');
  const [idDocPreviewUrl, setIdDocPreviewUrl] = useState('');
  const [kycDocType, setKycDocType] = useState<'Aadhaar Card' | 'PAN Card' | 'Passport' | 'Voter ID'>('Aadhaar Card');
  const [payoutTab, setPayoutTab] = useState<'bank' | 'upi'>('bank');
  const [nickname, setNickname] = useState('');
  const [verifDob, setVerifDob] = useState('');
  const [verifLangs, setVerifLangs] = useState<string[]>([]);
  const [panNumber, setPanNumber] = useState('');
  const [voiceUrl, setVoiceUrl] = useState('');
  const [voicePreviewUrl, setVoicePreviewUrl] = useState('');
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const [selfieCamOpen, setSelfieCamOpen] = useState(false);
  const selfieVideoRef = useRef<HTMLVideoElement | null>(null);
  const selfieStreamRef = useRef<MediaStream | null>(null);
  const [bankHolder, setBankHolder] = useState('');
  const [bankAcc, setBankAcc] = useState('');
  const [bankConfirm, setBankConfirm] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankUpi, setBankUpi] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeFemaleApplicant = onboardingUser?.role === 'female' ? onboardingUser : femaleUser;
  const verifToken = getPortalToken('onboarding') || getPortalToken('female');
  const withToken = (url?: string) => {
    if (!url) return '';
    if (url.includes('/api/media/view') && verifToken && !url.includes('token=')) {
      return `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(verifToken)}`;
    }
    return url;
  };

  const formatDobInput = (raw: string): string => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
  };

  const validateDob = (dob: string): string | null => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob.trim());
    if (!m) return 'Please enter a valid date of birth in DD/MM/YYYY format.';
    const dd = Number(m[1]);
    const mm = Number(m[2]);
    const yyyy = Number(m[3]);
    const currentYear = new Date().getFullYear();
    if (yyyy < 1900 || yyyy > currentYear || mm < 1 || mm > 12 || dd < 1 || dd > 31) {
      return 'Please enter a valid calendar date of birth (DD/MM/YYYY).';
    }
    const dt = new Date(yyyy, mm - 1, dd);
    if (dt.getFullYear() !== yyyy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) {
      return 'Please enter a valid calendar date of birth (DD/MM/YYYY).';
    }
    let age = currentYear - yyyy;
    const now = new Date();
    const monthDiff = now.getMonth() - (mm - 1);
    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dd)) age--;
    if (age < 18) return 'You must be 18 years or older to join JOD.';
    return null;
  };

  useEffect(() => {
    if (!activeFemaleApplicant) return;
    if (!nickname) setNickname(activeFemaleApplicant.nickname || activeFemaleApplicant.displayName || '');
    if (activeFemaleApplicant.dob) setVerifDob(formatDobInput(activeFemaleApplicant.dob));
    if (activeFemaleApplicant.languages?.length) setVerifLangs(activeFemaleApplicant.languages);
    if (activeFemaleApplicant.selfieUrl && !selfieUrl) {
      setSelfieUrl(activeFemaleApplicant.selfieUrl);
      setSelfieCaptured(true);
    }
    if (activeFemaleApplicant.idDocumentUrl && !idDocUrl) {
      setIdDocUrl(activeFemaleApplicant.idDocumentUrl);
      setIdUploaded(true);
    }
    if (activeFemaleApplicant.voiceVerificationUrl && !voiceUrl) {
      setVoiceUrl(activeFemaleApplicant.voiceVerificationUrl);
    }
    if (activeFemaleApplicant.panNumber && !panNumber) setPanNumber(activeFemaleApplicant.panNumber);
    if (activeFemaleApplicant.bankAccountNumber && !bankAcc) setBankAcc(activeFemaleApplicant.bankAccountNumber);
    if (activeFemaleApplicant.upiId && !bankUpi) setBankUpi(activeFemaleApplicant.upiId);
  }, [activeFemaleApplicant?.id]);

  useEffect(() => {
    if (!isRecordingVoice) return;
    const t = setInterval(() => setVoiceSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecordingVoice]);

  const stopSelfieCamera = () => {
    if (selfieStreamRef.current) {
      selfieStreamRef.current.getTracks().forEach((t) => t.stop());
      selfieStreamRef.current = null;
    }
    setSelfieCamOpen(false);
  };

  useEffect(() => {
    if (selfieCamOpen && selfieVideoRef.current && selfieStreamRef.current) {
      selfieVideoRef.current.srcObject = selfieStreamRef.current;
      selfieVideoRef.current.play().catch(() => {});
    }
  }, [selfieCamOpen]);

  useEffect(() => {
    return () => {
      if (selfieStreamRef.current) {
        selfieStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [screenId]);

  useEffect(() => {
    setErrorMsg('');
  }, [screenId]);

  useEffect(() => {
    if (screenId !== 'O07' && screenId !== 'O08') return;
    setResendSec(28);
    const t = setInterval(() => setResendSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [screenId]);

  const openPolicyByKey = (keyword: string) => {
    const pol = db?.policies.find((p) => p.title.toLowerCase().includes(keyword.toLowerCase()));
    if (pol) setActivePolicy(pol);
  };

  const handleLogin = async (role: 'male' | 'female') => {
    setBusy(true);
    setErrorMsg('');
    try {
      const idVal = identifier.trim() || emailInput.trim();
      if (!idVal) {
        setErrorMsg('Please enter your registered email address or mobile number.');
        setBusy(false);
        return;
      }
      if (!password.trim()) {
        setErrorMsg('Please enter your password.');
        setBusy(false);
        return;
      }
      const res = await api<{ token: string; user: any }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: idVal, password, role }),
      });
      setPortalAuth(role, res.token, res.user.id);
      setPortalAuth('onboarding', res.token, res.user.id);
      notify(`Welcome back, ${res.user.displayName}!`, 'success');
      if (role === 'female') {
        if (res.user.verificationStatus === 'Pending') {
          navigate('O15');
          return;
        }
        if (res.user.verificationStatus === 'Rejected') {
          navigate('O16');
          return;
        }
        switchPortal('female', 'F01');
      } else {
        switchPortal('male', 'M01');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (role: 'male' | 'female') => {
    setBusy(true);
    setErrorMsg('');
    try {
      if (!regName.trim()) {
        setErrorMsg('Please enter your full name.');
        setBusy(false);
        return;
      }
      if (!regMobile.trim()) {
        setErrorMsg('Please enter your mobile number.');
        setBusy(false);
        return;
      }
      if (!regEmail.trim()) {
        setErrorMsg('Please enter your email address.');
        setBusy(false);
        return;
      }
      const dobErr = validateDob(regDob);
      if (dobErr) {
        setErrorMsg(dobErr);
        setBusy(false);
        return;
      }
      if (!password || password.trim().length < 6) {
        setErrorMsg('Please enter a password (at least 6 characters).');
        setBusy(false);
        return;
      }
      const res = await api<{
        token: string;
        user: any;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role,
          name: regName.trim(),
          mobile: regMobile.trim(),
          email: regEmail.trim(),
          dob: regDob.trim(),
          city: regCity.trim(),
          latitude: regLat,
          longitude: regLng,
          locationLabel: regLocationLabel,
          languages: normalizeLanguageList(regLangs, role === 'female' ? 0 : 3),
          password: password.trim(),
        }),
      });
      setPortalAuth('onboarding', res.token, res.user.id);
      setPortalAuth(role, res.token, res.user.id);
      setOtpDigits(['', '', '', '', '', '']);
      notify('Account created! Enter the verification code sent to your email.', 'success');
      navigate('O08', { role });
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (channel: 'mobile' | 'email') => {
    setBusy(true);
    setErrorMsg('');
    try {
      const code = otpDigits.join('');
      await api('/api/auth/verify-otp', {
        method: 'POST',
        portalOverride: 'onboarding',
        body: JSON.stringify({ code, channel }),
      });
      notify(channel === 'mobile' ? 'Mobile verified!' : 'Email verified!', 'success');
      if (channel === 'mobile') {
        if (params.previewEmailOtp) setOtpDigits(String(params.previewEmailOtp).split(''));
        navigate('O08', params);
      } else {
        navigate('O10', params);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  };

  // O01 • Splash screen
  if (screenId === 'O01') {
    return (
      <MobileShell dark>
        <div className="relative flex-1 flex flex-col justify-between items-center px-6 py-12 text-center overflow-hidden bg-gradient-to-br from-[#FF0F80] via-[#C600A8] to-[#5B00C8]">
          {/* Vibrant glow orbs + holographic sweep */}
          <div className="jod-holo-sweep" />
          <div className="absolute -top-16 -left-16 w-64 h-64 rounded-full bg-[#FF5FB8]/50 blur-3xl pointer-events-none" />
          <div className="absolute top-1/3 -right-20 w-64 h-64 rounded-full bg-[#9B30FF]/45 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 left-1/4 w-72 h-72 rounded-full bg-[#FF2E93]/40 blur-3xl pointer-events-none" />

          <div />
          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-white/95 rounded-3xl px-7 py-5 shadow-[0_18px_44px_rgba(60,0,90,0.35)] mb-7 jod-float-slow">
              <JodLogo variant="stacked" className="h-32 w-auto" />
            </div>
            <h1 className="font-display font-extrabold text-2xl tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
              Meet. Connect. Belong.
            </h1>
            <p className="text-sm text-white/90 font-medium mt-2">Real people. Real conversations.</p>
          </div>
          <div className="relative z-10 w-full space-y-3">
            <button
              type="button"
              onClick={() => navigate('O02')}
              className="w-full bg-white text-[#F10082] font-extrabold text-sm rounded-2xl py-3.5 shadow-[0_10px_26px_rgba(60,0,90,0.3)] hover:bg-[#FFF5FC] active:scale-[0.98] transition cursor-pointer"
            >
              Get started
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O02 • Choose account type
  if (screenId === 'O02') {
    return (
      <MobileShell>
        <MobileHeader brandMode="onboarding" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <div className="mb-5">
              <h2 className="font-display font-extrabold text-2xl text-[#250842]">Welcome to JOD</h2>
              <p className="text-xs text-[#6B5082] mt-1">Choose how you want to experience JOD</p>
            </div>

            <div className="space-y-4">
              <div
                onClick={() => setSelectedRole('male')}
                className={`jod-gloss-card rounded-3xl p-4 border transition cursor-pointer ${
                  selectedRole === 'male'
                    ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_12px_26px_rgba(241,0,130,0.14)]'
                    : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                }`}
              >
                <div className="flex items-center gap-3.5 mb-3.5">
                  <div className="w-15 h-15 rounded-full p-[2.5px] bg-gradient-to-br from-[#FF0F80] to-[#7200D7] shadow-sm shrink-0">
                    <img
                      src="/src/assets/images/profile_male_onboarding.jpg"
                      alt="Male user"
                      className="w-full h-full rounded-full object-cover border-2 border-white"
                    />
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-lg text-[#250842]">Male</div>
                    <div className="text-xs text-[#6B5082] font-medium">Discover, chat & go live</div>
                  </div>
                </div>
                <PrimaryButton onClick={() => navigate('O03')}>Continue as Male</PrimaryButton>
              </div>

              <div
                onClick={() => setSelectedRole('female')}
                className={`jod-gloss-card rounded-3xl p-4 border transition cursor-pointer ${
                  selectedRole === 'female'
                    ? 'border-[#F10082] ring-2 ring-[#FCE5F4] shadow-[0_12px_26px_rgba(241,0,130,0.14)]'
                    : 'border-[#EED9F0] hover:border-[#D7B6EF]'
                }`}
              >
                <div className="flex items-center gap-3.5 mb-3.5">
                  <div className="w-15 h-15 rounded-full p-[2.5px] bg-gradient-to-br from-[#FF0F80] to-[#7200D7] shadow-sm shrink-0">
                    <img
                      src="/src/assets/images/profile_ananya_1797869167398.jpg"
                      alt="Female creator"
                      className="w-full h-full rounded-full object-cover border-2 border-white"
                    />
                  </div>
                  <div>
                    <div className="font-display font-extrabold text-lg text-[#250842]">Female</div>
                    <div className="text-xs text-[#6B5082] font-medium">Connect, host & earn</div>
                  </div>
                </div>
                <PrimaryButton onClick={() => navigate('O04')}>Continue as Female</PrimaryButton>
              </div>
            </div>
          </div>

          <div className="pt-6 space-y-3">
            <p className="text-xs text-[#765C89]">
              18+ •{' '}
              <button type="button" onClick={() => openPolicyByKey('terms')} className="underline cursor-pointer">
                Terms
              </button>{' '}
              &{' '}
              <button type="button" onClick={() => openPolicyByKey('privacy')} className="underline cursor-pointer">
                privacy
              </button>{' '}
              apply
            </p>
            <PrimaryButton onClick={() => navigate(selectedRole === 'male' ? 'O03' : 'O04')}>
              Continue
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O03 • Male sign in & O04 • Female sign in
  if (screenId === 'O03' || screenId === 'O04') {
    const isFemale = screenId === 'O04';
    return (
      <MobileShell>
        <MobileHeader title={isFemale ? 'Female sign in' : 'Male sign in'} onBack={() => navigate('O02')} />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-5">
              {isFemale ? 'Welcome back, creator' : 'Welcome back'}
            </h2>
            <div className="space-y-4">
              <FormInput
                label="Mobile number"
                placeholder="+91 Enter mobile number"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
              <FormInput
                label="Email address"
                type="email"
                placeholder={isFemale ? 'ananya@jod.example' : 'rahul@jod.example'}
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <div>
                <label className="block text-xs font-bold text-[#301050] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-11 text-sm text-[#301050] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((v) => !v)}
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7200D7] hover:bg-[#FCE5F4] transition cursor-pointer"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {errorMsg && (
                <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}
              <div className="flex items-center justify-between text-xs font-semibold pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotReturnScreen(isFemale ? 'O04' : 'O03');
                    if (emailInput) setIdentifier(emailInput);
                    setResetOtp('');
                    setNewPass('');
                    setConfirmPass('');
                    setUserForgotStep('email');
                    setErrorMsg('');
                    navigate('O09');
                  }}
                  className="text-[#7200D7] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  onClick={() => navigate(isFemale ? 'O06' : 'O05')}
                  className="text-[#F10082] hover:underline cursor-pointer"
                >
                  Create new account →
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 space-y-2.5">
            <PrimaryButton disabled={busy} onClick={() => handleLogin(isFemale ? 'female' : 'male')}>
              {busy ? 'Signing in...' : 'Continue'}
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O05 • Male registration & O06 • Female registration
  if (screenId === 'O05' || screenId === 'O06') {
    const isFemale = screenId === 'O06';
    return (
      <MobileShell>
        <MobileHeader
          title={isFemale ? 'Female registration' : 'Male registration'}
          onBack={() => navigate(isFemale ? 'O04' : 'O03')}
        />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-4">
              {isFemale ? 'Start your earning profile' : 'Create your account'}
            </h2>
            <div className="space-y-3.5">
              <FormInput
                label="Full name"
                placeholder="Enter name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
              />
              <FormInput
                label="Mobile"
                placeholder="+91 98480 00000"
                value={regMobile}
                onChange={(e) => setRegMobile(e.target.value)}
              />
              <FormInput
                label="Email"
                type="email"
                placeholder="Enter email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
              />
              <div>
                <label className="block text-xs font-bold text-[#301050] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showRegPass ? 'text' : 'password'}
                    placeholder="Create password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-11 text-sm text-[#301050] transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass((v) => !v)}
                    aria-label={showRegPass ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7200D7] hover:bg-[#FCE5F4] transition cursor-pointer"
                  >
                    {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <FormInput
                label="Date of birth"
                placeholder="DD/MM/YYYY"
                inputMode="numeric"
                maxLength={10}
                value={regDob}
                onChange={(e) => setRegDob(formatDobInput(e.target.value))}
                helper="Format: DD/MM/YYYY • Must be 18 or older to join JOD."
              />
              {isFemale ? (
                <>
                  <CityAutocompleteInput
                    label="City"
                    value={regCity}
                    onChangeText={setRegCity}
                    onSelectLocation={(loc) => {
                      setRegCity(loc.city);
                      setRegLat(loc.latitude);
                      setRegLng(loc.longitude);
                      setRegLocationLabel(loc.label);
                    }}
                  />
                  <LanguagePickerGrid
                    selected={regLangs}
                    onChange={setRegLangs}
                    maxSelect={0}
                    title="Languages you prefer (select multiple)"
                    subtitle="Stream, call & chat with users in these languages"
                  />
                </>
              ) : (
                <>
                  <LanguagePickerGrid
                    selected={regLangs}
                    onChange={setRegLangs}
                    maxSelect={3}
                    title="Talk to creators in these languages (up to 3)"
                    subtitle="Only creators speaking your selected languages will be shown"
                    onLimitReached={() => notify('You can select up to 3 languages', 'info')}
                  />
                  <CityAutocompleteInput
                    label="City"
                    value={regCity}
                    onChangeText={setRegCity}
                    onSelectLocation={(loc) => {
                      setRegCity(loc.city);
                      setRegLat(loc.latitude);
                      setRegLng(loc.longitude);
                      setRegLocationLabel(loc.label);
                    }}
                  />
                </>
              )}
              {errorMsg && (
                <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}
            </div>
          </div>
          <div className="pt-5">
            <PrimaryButton disabled={busy} onClick={() => handleRegister(isFemale ? 'female' : 'male')}>
              {busy ? 'Creating...' : isFemale ? 'Continue' : 'Create account'}
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O07 / O08 • Email verification (Mobile OTP removed)
  if (screenId === 'O07' || screenId === 'O08') {
    const previewCode = params.previewEmailOtp;
    return (
      <MobileShell>
        <MobileHeader title="Email verification" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050]">Verify your email</h2>
            <p className="text-sm text-[#765C89] mt-1">
              Code sent to {onboardingUser?.email || regEmail || 'your registered email'}
            </p>

            {previewCode && (
              <div className="mt-3 px-3.5 py-2 rounded-xl bg-[#FCE5F4] text-[#7200D7] text-xs font-bold">
                Verification code (preview): {previewCode}
              </div>
            )}

            <div className="grid grid-cols-6 gap-2.5 my-7">
              {otpDigits.map((d, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                  maxLength={6}
                  value={d}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    if (!digits) {
                      const next = [...otpDigits];
                      next[idx] = '';
                      setOtpDigits(next);
                      return;
                    }
                    if (digits.length > 1) {
                      const next = [...otpDigits];
                      for (let i = 0; i < digits.length && idx + i < 6; i++) {
                        next[idx + i] = digits[i];
                      }
                      setOtpDigits(next);
                      const focusIdx = Math.min(5, idx + digits.length - 1);
                      otpRefs.current[focusIdx]?.focus();
                      return;
                    }
                    const next = [...otpDigits];
                    next[idx] = digits;
                    setOtpDigits(next);
                    if (idx < 5) {
                      otpRefs.current[idx + 1]?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
                      e.preventDefault();
                      const next = [...otpDigits];
                      next[idx - 1] = '';
                      setOtpDigits(next);
                      otpRefs.current[idx - 1]?.focus();
                    }
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                    if (!pasted) return;
                    e.preventDefault();
                    const next = ['', '', '', '', '', ''];
                    for (let i = 0; i < pasted.length; i++) {
                      next[i] = pasted[i];
                    }
                    setOtpDigits(next);
                    otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
                  }}
                  className="h-14 bg-white border border-[#EED9F0] rounded-2xl text-center text-lg font-bold text-[#7200D7] focus:outline-none focus:border-[#F10082]"
                />
              ))}
            </div>

            <div className="text-xs text-[#765C89]">
              {resendSec > 0 ? (
                `Resend code in 00:${String(resendSec).padStart(2, '0')}`
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api('/api/auth/resend-otp', {
                        method: 'POST',
                        portalOverride: 'onboarding',
                        body: JSON.stringify({ channel: 'email' }),
                      });
                      setResendSec(28);
                      notify('Verification code resent to your email!', 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to resend code', 'error');
                    }
                  }}
                  className="text-[#7200D7] font-semibold hover:underline cursor-pointer"
                >
                  Resend verification code
                </button>
              )}
            </div>

            {errorMsg && (
              <div className="mt-3 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                {errorMsg}
              </div>
            )}
          </div>

          <PrimaryButton disabled={busy} onClick={() => handleVerifyOtp('email')}>
            {busy ? 'Verifying...' : 'Verify email'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O09 • Reset password
  if (screenId === 'O09') {
    const targetAccount = identifier || emailInput || (forgotReturnScreen === 'O04' ? 'ananya@jod.example' : 'rahul@jod.example');

    return (
      <MobileShell>
        <MobileHeader
          title="Forgot password"
          onBack={() => {
            if (userForgotStep === 'reset') setUserForgotStep('code');
            else if (userForgotStep === 'code') setUserForgotStep('email');
            else navigate(forgotReturnScreen);
          }}
        />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-1">
              {userForgotStep === 'email'
                ? 'Verify your account'
                : userForgotStep === 'code'
                  ? 'Authentication code'
                  : 'Create new password'}
            </h2>
            <p className="text-xs text-[#6B5082] mb-5">
              {userForgotStep === 'email'
                ? 'Enter your registered email ID or mobile number to receive a verification code'
                : userForgotStep === 'code'
                  ? `Enter the 6-digit authentication code sent to ${targetAccount}`
                  : 'Enter and confirm your new password'}
            </p>

            {userForgotStep === 'email' && (
              <div className="space-y-4">
                <FormInput
                  label="Email ID or mobile"
                  placeholder={forgotReturnScreen === 'O04' ? 'ananya@jod.example' : 'rahul@jod.example'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
                {errorMsg && (
                  <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>
            )}

            {userForgotStep === 'code' && (
              <div className="space-y-4">
                <FormInput
                  label="Authentication code"
                  placeholder="Enter 6-digit code"
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                />
                {errorMsg && (
                  <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>
            )}

            {userForgotStep === 'reset' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#301050] mb-1.5">New password</label>
                  <div className="relative">
                    <input
                      type={showResetPass ? 'text' : 'password'}
                      placeholder="Enter new password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      className="w-full bg-white border border-[#EED9F0] focus:border-[#F10082] focus:outline-none rounded-2xl px-4 py-3 pr-11 text-sm text-[#301050] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPass((v) => !v)}
                      aria-label={showResetPass ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-[#7200D7] hover:bg-[#FCE5F4] transition cursor-pointer"
                    >
                      {showResetPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <FormInput
                  label="Confirm password"
                  type={showResetPass ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                />
                {errorMsg && (
                  <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                    {errorMsg}
                  </div>
                )}
              </div>
            )}
          </div>

          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              setErrorMsg('');
              if (userForgotStep === 'email') {
                if (!identifier.trim()) {
                  setErrorMsg('Please enter your registered email ID or mobile number.');
                  return;
                }
                setBusy(true);
                try {
                  await api('/api/auth/forgot-password', {
                    method: 'POST',
                    body: JSON.stringify({ identifier: targetAccount }),
                  });
                  notify(`Verification code sent to ${targetAccount}`, 'info');
                  setUserForgotStep('code');
                } catch (err: any) {
                  setErrorMsg(err.message);
                } finally {
                  setBusy(false);
                }
                return;
              }
              if (userForgotStep === 'code') {
                if (!/^\d{6}$/.test(resetOtp.trim())) {
                  setErrorMsg('Enter the 6-digit authentication code.');
                  return;
                }
                notify('Code entered. Set your new password below.', 'success');
                setUserForgotStep('reset');
                return;
              }
              if (newPass.trim().length < 6) {
                setErrorMsg('New password must be at least 6 characters.');
                return;
              }
              if (newPass !== confirmPass) {
                setErrorMsg('Passwords do not match.');
                return;
              }
              setBusy(true);
              try {
                await api('/api/auth/reset-password', {
                  method: 'POST',
                  body: JSON.stringify({
                    identifier: targetAccount,
                    otp: resetOtp,
                    newPassword: newPass,
                  }),
                });
                setPassword(newPass);
                setUserForgotStep('email');
                notify('Password updated! You can now sign in.', 'success');
                navigate(forgotReturnScreen);
              } catch (err: any) {
                setErrorMsg(err.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy
              ? 'Resetting...'
              : userForgotStep === 'email'
                ? 'Send Authentication Code'
                : userForgotStep === 'code'
                  ? 'Verify Code'
                  : 'Reset Password'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O10 • Age & consent
  if (screenId === 'O10') {
    const allChecked = consents.age18 && consents.tos && consents.privacy && consents.guidelines;
    const rows = [
      { key: 'age18' as const, title: 'I confirm I am 18 or older', sub: 'Required', policy: '' },
      { key: 'tos' as const, title: 'Terms of service', sub: 'Read terms', policy: 'terms' },
      { key: 'privacy' as const, title: 'Privacy policy', sub: 'Read policy', policy: 'privacy' },
      { key: 'guidelines' as const, title: 'Community guidelines', sub: 'Read guidelines', policy: 'community' },
    ];
    return (
      <MobileShell>
        <MobileHeader title="Age & consent" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-5">Before you continue</h2>
            <div className="space-y-3">
              {rows.map((r) => (
                <div
                  key={r.key}
                  className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => setConsents((c) => ({ ...c, [r.key]: !c[r.key] }))}
                    className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                        consents[r.key]
                          ? 'jod-gradient text-white shadow-xs'
                          : 'bg-[#F5EBF8] text-[#765C89]'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </span>
                    <div>
                      <div className="font-display font-bold text-sm text-[#250842]">{r.title}</div>
                      <div className="text-xs text-[#6B5082]">{r.sub}</div>
                    </div>
                  </button>
                  {r.policy && (
                    <button
                      type="button"
                      onClick={() => openPolicyByKey(r.policy)}
                      className="p-1.5 text-[#765C89] hover:text-[#F10082] cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <PrimaryButton
            disabled={!allChecked || busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api('/api/auth/consent', { method: 'POST', portalOverride: 'onboarding' });
                const role = params.role || onboardingUser?.role || 'female';
                navigate(role === 'male' ? 'O11' : 'O12', { role });
              } catch (err: any) {
                notify(err.message, 'error');
              } finally {
                setBusy(false);
              }
            }}
          >
            Agree and continue
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O11 • Male profile setup & O12 • Female profile details
  if (screenId === 'O11' || screenId === 'O12') {
    const isFemale = screenId === 'O12';
    return (
      <MobileShell>
        <MobileHeader title={isFemale ? 'Female profile details' : 'Male profile setup'} />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-4">
              {isFemale ? 'Build your creator profile' : 'Complete your profile'}
            </h2>
            <div className="space-y-3.5">
              <div>
                <span className="block text-xs font-bold text-[#301050] mb-1.5">
                  {isFemale ? 'Profile photos' : 'Profile photo'}
                </span>
                <label className="jod-gloss-card border border-[#EED9F0] rounded-2xl px-4 py-3 flex items-center justify-between cursor-pointer hover:border-[#F10082] transition">
                  <div className="flex items-center gap-3">
                    {regAvatarUrl ? (
                      <img src={regAvatarUrl} alt="Profile" className="w-10 h-10 rounded-xl object-cover border border-[#EED9F0]" />
                    ) : null}
                    <span className="text-sm text-[#6B5082]">
                      {regAvatarUrl ? 'Photo uploaded ✓' : isFemale ? 'Upload portrait photo' : 'Upload photo (optional)'}
                    </span>
                  </div>
                  <Upload className="w-4 h-4 text-[#F10082]" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setBusy(true);
                        notify('Uploading photo...', 'info');
                        const url = await uploadMedia(file, 'avatars', 'onboarding');
                        setRegAvatarUrl(url);
                        notify('Photo uploaded!', 'success');
                      } catch (err: any) {
                        notify(err?.message || 'Unable to upload photo', 'error');
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
              </div>
              <FormInput
                label="Display name"
                placeholder="Your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              {isFemale ? (
                <>
                  <FormInput
                    label="About me"
                    placeholder="Write a short bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <CityAutocompleteInput
                    label="City"
                    value={regCity}
                    onChangeText={setRegCity}
                    onSelectLocation={(loc) => {
                      setRegCity(loc.city);
                      setRegLat(loc.latitude);
                      setRegLng(loc.longitude);
                      setRegLocationLabel(loc.label);
                    }}
                  />
                </>
              )}
              <FormInput
                label="Interests"
                placeholder="Choose interests"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
              />
            </div>
          </div>

          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api('/api/users/profile', {
                  method: 'PATCH',
                  portalOverride: 'onboarding',
                  body: JSON.stringify({
                    displayName: displayName || onboardingUser?.displayName || '',
                    city: regCity,
                    latitude: regLat,
                    longitude: regLng,
                    locationLabel: regLocationLabel,
                    languages: normalizeLanguageList(regLangs, isFemale ? 0 : 3),
                    bio: bio || 'Friendly conversations and music.',
                    interests: interests.split(',').map((x) => x.trim()).filter(Boolean),
                    ...(regAvatarUrl ? { avatarUrl: regAvatarUrl, photos: [regAvatarUrl] } : {}),
                  }),
                });
                notify('Profile saved!', 'success');
                if (isFemale) navigate('O13');
                else switchPortal('male', 'M01');
              } catch (err: any) {
                notify(err.message, 'error');
              } finally {
                setBusy(false);
              }
            }}
          >
            {isFemale ? 'Continue' : 'Save profile'}
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O13 • Female verification (Nick name, DOB, Languages, Selfie, Voice, KYC, PAN, Bank & UPI)
  if (screenId === 'O13') {
    const resolvedNickname = nickname.trim() || displayName.trim() || activeFemaleApplicant?.displayName || 'Creator';
    const voiceParagraph = `Hello JOD team, my name is ${resolvedNickname}. I am recording this voice note to verify my creator profile on JOD. I confirm that I am 18 years or older and this account belongs to me.`;

    const startVoiceRecording = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
          notify('Microphone recording is not supported in this browser. You can upload a short audio clip instead.', 'error');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        voiceChunksRef.current = [];
        const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : '';
        const recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        setVoiceSeconds(0);
        setIsRecordingVoice(true);

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) voiceChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          setIsRecordingVoice(false);
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob = new Blob(voiceChunksRef.current, { type: mimeType });
          if (blob.size < 500) {
            notify('Recording too short. Please read the full paragraph clearly.', 'error');
            return;
          }
          const localUrl = URL.createObjectURL(blob);
          setVoicePreviewUrl(localUrl);
          const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
          const audioFile = new File([blob], `voice-verification.${ext}`, { type: mimeType });
          try {
            setBusy(true);
            notify('Uploading voice verification...', 'info');
            const uploadedUrl = await uploadMedia(audioFile, 'kyc', 'onboarding');
            setVoiceUrl(uploadedUrl);
            notify('Voice recording uploaded!', 'success');
          } catch (err: any) {
            notify(err?.message || 'Unable to upload voice recording', 'error');
          } finally {
            setBusy(false);
          }
        };

        recorder.start();
      } catch (err: any) {
        setIsRecordingVoice(false);
        notify(err?.message || 'Microphone permission denied. Please allow mic access to record.', 'error');
      }
    };

    const stopVoiceRecording = () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };

    return (
      <MobileShell>
        <MobileHeader title="Female Verification" />
        <div className="flex-1 flex flex-col justify-between p-5 space-y-5">
          <div className="space-y-4">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#301050] mb-1">Verify your creator profile</h2>
              <p className="text-xs text-[#6B5082]">
                Complete all details below. Our admin team verifies your selfie, voice recording, and KYC within 24–48 hours.
              </p>
            </div>

            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 space-y-3">
              <FormInput
                label="Nick name"
                placeholder="Enter your display / nick name"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
              />
              <FormInput
                label="Date of birth"
                placeholder="DD/MM/YYYY"
                inputMode="numeric"
                maxLength={10}
                value={verifDob}
                onChange={(e) => setVerifDob(formatDobInput(e.target.value))}
                helper="Format: DD/MM/YYYY • Must be 18 or older."
              />
              <LanguagePickerGrid
                selected={verifLangs}
                onChange={setVerifLangs}
                maxSelect={0}
                title="Languages (select multiple)"
                subtitle="Select the languages you will stream, call & chat in"
              />
            </div>

            {/* Take Selfie (Direct Front Camera) */}
            {selfieCamOpen ? (
              <div className="w-full jod-gloss-card border border-[#EED9F0] rounded-3xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">
                    Front Camera Active
                  </span>
                  <button
                    type="button"
                    onClick={stopSelfieCamera}
                    className="text-xs font-bold text-[#6B5082] hover:text-[#F10082] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="relative rounded-2xl overflow-hidden bg-black aspect-[3/4] max-h-72 mx-auto">
                  <video
                    ref={selfieVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                </div>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const video = selfieVideoRef.current;
                      if (!video || !video.videoWidth || !video.videoHeight) {
                        notify('Camera is still initializing, please wait a moment.', 'info');
                        return;
                      }
                      const canvas = document.createElement('canvas');
                      canvas.width = video.videoWidth;
                      canvas.height = video.videoHeight;
                      const ctx = canvas.getContext('2d');
                      if (ctx) {
                        ctx.translate(canvas.width, 0);
                        ctx.scale(-1, 1);
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                      }
                      canvas.toBlob(
                        async (blob) => {
                          if (!blob) {
                            notify('Unable to capture photo. Please try again.', 'error');
                            return;
                          }
                          stopSelfieCamera();
                          const localPreview = URL.createObjectURL(blob);
                          setSelfiePreviewUrl(localPreview);
                          const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: 'image/jpeg' });
                          try {
                            setBusy(true);
                            notify('Uploading selfie...', 'info');
                            const url = await uploadMedia(file, 'kyc', 'onboarding');
                            setSelfieUrl(url);
                            setSelfieCaptured(true);
                            notify('Selfie uploaded!', 'success');
                          } catch (err: any) {
                            notify(err?.message || 'Unable to upload selfie', 'error');
                          } finally {
                            setBusy(false);
                          }
                        },
                        'image/jpeg',
                        0.92
                      );
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full jod-gradient text-white text-xs font-extrabold shadow-md cursor-pointer disabled:opacity-60"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Selfie</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full jod-gloss-card border border-[#EED9F0] rounded-3xl py-6 px-4 flex flex-col items-center justify-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    try {
                      if (!navigator.mediaDevices?.getUserMedia) {
                        notify('Camera access is not supported in this browser.', 'error');
                        return;
                      }
                      let stream: MediaStream;
                      try {
                        stream = await navigator.mediaDevices.getUserMedia({
                          video: { facingMode: { ideal: 'user' } },
                          audio: false,
                        });
                      } catch {
                        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
                      }
                      selfieStreamRef.current = stream;
                      setSelfieCamOpen(true);
                    } catch (err: any) {
                      notify(err?.message || 'Camera permission denied. Please allow camera access.', 'error');
                    }
                  }}
                  className="flex flex-col items-center justify-center cursor-pointer group"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#FFE4F3] to-[#F3E8FF] border-2 border-white shadow-sm text-[#7200D7] flex items-center justify-center mb-2.5 overflow-hidden group-hover:scale-105 transition">
                    {selfiePreviewUrl || selfieUrl ? (
                      <img src={selfiePreviewUrl || withToken(selfieUrl)} alt="Selfie" className="w-full h-full object-cover" />
                    ) : selfieCaptured ? (
                      <CheckCircle2 className="w-10 h-10 text-[#117349]" />
                    ) : (
                      <Camera className="w-9 h-9" />
                    )}
                  </div>
                  <span className="font-bold text-sm text-[#F10082]">
                    {selfieUrl ? 'Selfie uploaded ✓ (Tap to retake)' : 'Take selfie'}
                  </span>
                  <span className="text-[11px] text-[#6B5082] mt-0.5">
                    Opens front camera directly for live verification
                  </span>
                </button>
              </div>
            )}

            {/* Voice Verification */}
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">
                  Voice Verification
                </div>
                {voiceUrl && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#117349] text-[11px] font-bold">
                    Uploaded ✓
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B5082]">Read this paragraph aloud while recording:</p>
              <div className="rounded-xl bg-[#FFF5FC] border border-[#F2D3E9] p-3 text-xs font-semibold text-[#301050] leading-relaxed">
                &ldquo;{voiceParagraph}&rdquo;
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isRecordingVoice ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={startVoiceRecording}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full jod-gradient text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {voiceUrl ? <RotateCcw className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    <span>{voiceUrl ? 'Re-record Voice' : 'Record Voice'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-600 text-white text-xs font-bold shadow-sm animate-pulse cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-white" />
                    <span>Stop Recording ({voiceSeconds}s)</span>
                  </button>
                )}

                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#EED9F0] text-xs font-bold text-[#7200D7] hover:bg-[#FFF5FA] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Audio</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        setBusy(true);
                        setVoicePreviewUrl(URL.createObjectURL(file));
                        notify('Uploading voice recording...', 'info');
                        const url = await uploadMedia(file, 'kyc', 'onboarding');
                        setVoiceUrl(url);
                        notify('Voice recording uploaded!', 'success');
                      } catch (err: any) {
                        notify(err?.message || 'Unable to upload audio', 'error');
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </label>
              </div>

              {(voicePreviewUrl || voiceUrl) && (
                <audio controls src={voicePreviewUrl || withToken(voiceUrl)} className="w-full h-9 mt-1" />
              )}
            </div>

            {/* KYC & Payout Details */}
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7200D7]">
                  KYC &amp; Payout Details
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FCE5F4] text-[#7200D7]">
                  100% Encrypted
                </span>
              </div>

              <SelectInput
                label="Government ID Type"
                value={kycDocType}
                onChange={(e) => setKycDocType(e.target.value as typeof kycDocType)}
                options={['Aadhaar Card', 'PAN Card', 'Passport', 'Voter ID']}
              />

              <label className="w-full text-left bg-[#FFF8FD] border border-dashed border-[#D7B6EF] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:border-[#F10082] transition">
                <div className="flex items-center gap-3 min-w-0">
                  {idDocPreviewUrl || idDocUrl ? (
                    <img
                      src={idDocPreviewUrl || withToken(idDocUrl)}
                      alt="KYC Preview"
                      className="w-11 h-11 rounded-xl object-cover border border-[#EED9F0] shrink-0"
                    />
                  ) : null}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#250842] truncate">
                      {idUploaded || idDocUrl ? `${kycDocType} uploaded ✓` : `Upload ${kycDocType}`}
                    </div>
                    <div className="text-[11px] text-[#6B5082] mt-0.5">
                      {idUploaded || idDocUrl ? 'Tap to replace document photo' : 'Clear front photo (JPG / PNG)'}
                    </div>
                  </div>
                </div>
                <Upload className="w-4 h-4 text-[#7200D7] shrink-0" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setIdDocPreviewUrl(URL.createObjectURL(file));
                    try {
                      setBusy(true);
                      notify(`Uploading ${kycDocType}...`, 'info');
                      const url = await uploadMedia(file, 'kyc', 'onboarding');
                      setIdDocUrl(url);
                      setIdUploaded(true);
                      notify(`${kycDocType} uploaded!`, 'success');
                    } catch (err: any) {
                      notify(err?.message || 'Unable to upload document', 'error');
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </label>

              <FormInput
                label="PAN Number"
                placeholder="ABCDE1234F"
                maxLength={10}
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                helper="10-character PAN (e.g. ABCDE1234F) for TDS & creator payouts"
              />

              <div className="pt-1 border-t border-[#F2DDF3] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#301050]">Payout Method</span>
                  <div className="inline-flex rounded-full bg-[#F5EBF8] p-0.5">
                    <button
                      type="button"
                      onClick={() => setPayoutTab('bank')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        payoutTab === 'bank' ? 'jod-gradient text-white shadow-xs' : 'text-[#6B5082]'
                      }`}
                    >
                      Bank Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayoutTab('upi')}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        payoutTab === 'upi' ? 'jod-gradient text-white shadow-xs' : 'text-[#6B5082]'
                      }`}
                    >
                      UPI ID
                    </button>
                  </div>
                </div>

                {payoutTab === 'bank' ? (
                  <div className="space-y-3">
                    <FormInput
                      label="Account Holder Name"
                      placeholder="As per bank passbook & PAN"
                      value={bankHolder}
                      onChange={(e) => setBankHolder(e.target.value)}
                    />
                    <FormInput
                      label="Bank Account Number"
                      placeholder="9 to 18 digit account number"
                      inputMode="numeric"
                      maxLength={18}
                      value={bankAcc}
                      onChange={(e) => setBankAcc(e.target.value.replace(/\D/g, ''))}
                    />
                    <FormInput
                      label="Confirm Account Number"
                      placeholder="Re-enter bank account number"
                      inputMode="numeric"
                      maxLength={18}
                      value={bankConfirm}
                      onChange={(e) => setBankConfirm(e.target.value.replace(/\D/g, ''))}
                    />
                    <FormInput
                      label="IFSC Code"
                      placeholder="SBIN0001234"
                      maxLength={11}
                      value={bankIfsc}
                      onChange={(e) => setBankIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                      helper="11-character bank IFSC code"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    <FormInput
                      label="UPI ID"
                      placeholder="yourname@okaxis / 9876543210@ybl"
                      value={bankUpi}
                      onChange={(e) => setBankUpi(e.target.value.trim())}
                      helper="Instant payouts via UPI (you can also add Bank Account)"
                    />
                  </div>
                )}
              </div>
            </div>

            {errorMsg && (
              <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                {errorMsg}
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-2">
            <PrimaryButton
              disabled={busy}
              onClick={async () => {
                setErrorMsg('');
                if (!nickname.trim()) {
                  setErrorMsg('Please enter your Nick name.');
                  return;
                }
                const verifDobErr = validateDob(verifDob);
                if (verifDobErr) {
                  setErrorMsg(verifDobErr);
                  return;
                }
                if (!verifLangs.length) {
                  setErrorMsg('Please select at least 1 language.');
                  return;
                }
                if (!selfieUrl) {
                  setErrorMsg('Please take/upload your selfie for verification.');
                  return;
                }
                if (!voiceUrl) {
                  setErrorMsg('Please record and upload your voice verification.');
                  return;
                }
                if (!idDocUrl) {
                  setErrorMsg('Please upload your KYC identity document.');
                  return;
                }
                if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber.trim())) {
                  setErrorMsg('Please enter a valid 10-character PAN number (e.g. ABCDE1234F).');
                  return;
                }
                if (payoutTab === 'bank') {
                  if (!bankHolder.trim()) {
                    setErrorMsg('Please enter the bank account holder name.');
                    return;
                  }
                  if (bankAcc.trim().length < 9 || bankAcc.trim().length > 18) {
                    setErrorMsg('Please enter a valid 9–18 digit bank account number.');
                    return;
                  }
                  if (bankConfirm.trim() !== bankAcc.trim()) {
                    setErrorMsg('Bank account numbers do not match.');
                    return;
                  }
                  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankIfsc.trim())) {
                    setErrorMsg('Please enter a valid 11-character IFSC code (e.g. SBIN0001234).');
                    return;
                  }
                } else {
                  if (!/^[\w.-]+@[\w.-]+$/.test(bankUpi.trim())) {
                    setErrorMsg('Please enter a valid UPI ID (e.g. name@okaxis).');
                    return;
                  }
                }
                setBusy(true);
                try {
                  await api('/api/auth/identity', {
                    method: 'POST',
                    portalOverride: verifToken === getPortalToken('female') ? 'female' : 'onboarding',
                    body: JSON.stringify({
                      nickname: nickname.trim(),
                      dob: verifDob.trim(),
                      languages: normalizeLanguageList(verifLangs, 0),
                      selfieUrl,
                      idDocumentUrl: idDocUrl,
                      voiceVerificationUrl: voiceUrl,
                      voicePromptText: voiceParagraph,
                      panNumber: panNumber.trim().toUpperCase(),
                      bankAccountNumber: bankAcc.trim(),
                      ifsc: bankIfsc.trim().toUpperCase() || undefined,
                      upiId: bankUpi.trim(),
                      accountHolder: bankHolder.trim() || activeFemaleApplicant?.name || nickname.trim(),
                    }),
                  });
                  await refreshState();
                  notify('Verification submitted! Your ID is under review (24–48 hours).', 'success');
                  navigate('O15');
                } catch (err: any) {
                  setErrorMsg(err.message || 'Unable to submit verification');
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? 'Submitting...' : 'Submit for Verification'}
            </PrimaryButton>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O14 • Female payout setup
  if (screenId === 'O14') {
    return (
      <MobileShell>
        <MobileHeader title="Female payout setup" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050] mb-4">Add payout details</h2>
            <div className="space-y-3.5">
              <FormInput
                label="Account holder"
                placeholder="Legal name"
                value={bankHolder}
                onChange={(e) => setBankHolder(e.target.value)}
              />
              <FormInput
                label="Bank account"
                placeholder="Enter number"
                value={bankAcc}
                onChange={(e) => setBankAcc(e.target.value)}
              />
              <FormInput
                label="Confirm account"
                placeholder="Re-enter number"
                value={bankConfirm}
                onChange={(e) => setBankConfirm(e.target.value)}
              />
              <FormInput
                label="IFSC"
                placeholder="HDFC0001234"
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value)}
              />
              <FormInput
                label="UPI ID"
                placeholder="Optional (e.g. name@upi)"
                value={bankUpi}
                onChange={(e) => setBankUpi(e.target.value)}
              />
              {errorMsg && (
                <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {errorMsg}
                </div>
              )}
            </div>
          </div>

          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              if (!bankHolder.trim() || (!bankAcc.trim() && !bankUpi.trim())) {
                setErrorMsg('Please enter account holder name and bank account or UPI ID.');
                return;
              }
              if (bankAcc && bankConfirm && bankAcc !== bankConfirm) {
                setErrorMsg('Bank account numbers do not match.');
                return;
              }
              setBusy(true);
              setErrorMsg('');
              try {
                await api('/api/payouts/accounts', {
                  method: 'POST',
                  portalOverride: 'onboarding',
                  body: JSON.stringify({
                    accountHolder: bankHolder.trim(),
                    bankName: 'Primary Bank',
                    accountNumber: bankAcc.trim(),
                    ifsc: bankIfsc.trim().toUpperCase(),
                    upiId: bankUpi.trim() || undefined,
                  }),
                });
                notify('Profile saved! Redirecting to Female Creator dashboard.', 'success');
                switchPortal('female', 'F01');
              } catch (err: any) {
                setErrorMsg(err.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Save and submit
          </PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O15 • Female approval pending (Verification Gate)
  if (screenId === 'O15') {
    const applicant = activeFemaleApplicant;
    return (
      <MobileShell>
        <MobileHeader title="Account Under Verification" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050]">Your ID is under verification</h2>
            <StatusCircle variant="success" />
            <div className="space-y-3 mt-2">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                Please wait 24 to 48 hours while our admin team verifies your profile, selfie, voice recording, and KYC details. You cannot access the app until verification is approved.
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#250842]">Nick name &amp; DOB</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  {applicant?.nickname || applicant?.displayName || '—'} • {applicant?.dob || '—'}
                </div>
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#250842]">Selfie &amp; Voice Verification</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  Selfie: {applicant?.selfieUrl ? 'Submitted' : 'Missing'} • Voice: {applicant?.voiceVerificationUrl ? 'Submitted' : 'Missing'}
                </div>
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#250842]">KYC, PAN, Bank &amp; UPI</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  {applicant?.panNumber ? `PAN: ${applicant.panNumber}` : 'KYC Pending'} • {applicant?.upiId || applicant?.bankAccountNumber || 'Payout Pending'}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-4">
            <button
              type="button"
              disabled
              className="w-full py-3.5 rounded-full bg-[#EFE5F5] text-[#8E76A3] font-display font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
            >
              <Radio className="w-4 h-4" />
              <span>Go Online (Unlocks after verification)</span>
            </button>
            <PrimaryButton
              onClick={async () => {
                await refreshState();
                const latest = db?.users.find((u) => u.id === applicant?.id);
                if (latest?.verificationStatus === 'Approved') {
                  notify('Congratulations! Your creator profile was approved.', 'success');
                  navigate('O17');
                } else if (latest?.verificationStatus === 'Rejected') {
                  notify('Admin requested updates to your verification details.', 'info');
                  navigate('O16');
                } else {
                  notify('Your account is still under verification (24–48 hours).', 'info');
                }
              }}
            >
              Check verification status
            </PrimaryButton>
            <OutlineButton onClick={() => navigate('O13')}>Edit verification details</OutlineButton>
            <button
              type="button"
              onClick={() => {
                setPortalAuth('female', null, null);
                setPortalAuth('onboarding', null, null);
                navigate('O04', {}, 'onboarding');
              }}
              className="w-full text-center text-xs font-bold text-[#765C89] hover:text-[#F10082] py-1 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </MobileShell>
    );
  }

  // O16 • Female approval rejected
  if (screenId === 'O16') {
    const rejectedUser =
      (onboardingUser?.verificationStatus === 'Rejected' ? onboardingUser : null) ||
      db?.users.find((u) => u.verificationStatus === 'Rejected');
    return (
      <MobileShell>
        <MobileHeader title="Female approval rejected" />
        <div className="flex-1 flex flex-col justify-between p-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#301050]">Action required</h2>
            <StatusCircle variant="danger" />
            <div className="space-y-3 mt-2">
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
                Your selfie needs to be clearer.
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#250842]">Reason</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  {rejectedUser?.verificationRejectionReason || 'Face not fully visible'}
                </div>
              </div>
              <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
                <div className="font-bold text-sm text-[#250842]">Next step</div>
                <div className="text-xs text-[#6B5082] mt-0.5">
                  {rejectedUser?.verificationNextStep || 'Retake selfie in good light'}
                </div>
              </div>
            </div>
          </div>

          <PrimaryButton onClick={() => navigate('O13')}>Resubmit documents</PrimaryButton>
        </div>
      </MobileShell>
    );
  }

  // O17 • Female approval success
  return (
    <MobileShell>
      <MobileHeader title="Female approval success" />
      <div className="flex-1 flex flex-col justify-between p-5">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#301050]">You&apos;re approved!</h2>
          <StatusCircle variant="success" />
          <div className="space-y-3 mt-2">
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4 text-sm font-bold text-[#250842]">
              Your verified earning profile is active.
            </div>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
              <div className="font-bold text-sm text-[#250842]">Profile</div>
              <div className="text-xs text-[#117349] font-semibold mt-0.5">Verified</div>
            </div>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
              <div className="font-bold text-sm text-[#250842]">Payout</div>
              <div className="text-xs text-[#117349] font-semibold mt-0.5">Ready</div>
            </div>
            <div className="jod-gloss-card border border-[#EED9F0] rounded-2xl p-4">
              <div className="font-bold text-sm text-[#250842]">Availability</div>
              <div className="text-xs text-[#6B5082] mt-0.5">Offline until enabled</div>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <PrimaryButton
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                if (onboardingUser && onboardingUser.role === 'female') {
                  promoteOnboardingAuth('female');
                }
                await api('/api/users/availability', {
                  method: 'PATCH',
                  portalOverride: 'female',
                  body: JSON.stringify({ online: true }),
                });
                notify('You are now Online!', 'success');
                switchPortal('female', 'F01');
              } catch (err: any) {
                notify(err?.message || 'Unable to go online', 'error');
                switchPortal('female', 'F01');
              } finally {
                setBusy(false);
              }
            }}
          >
            Go Online &amp; Open Dashboard
          </PrimaryButton>
          <OutlineButton
            onClick={() => {
              if (onboardingUser && onboardingUser.role === 'female') {
                promoteOnboardingAuth('female');
              }
              switchPortal('female', 'F01');
            }}
          >
            Open dashboard (stay Offline)
          </OutlineButton>
        </div>
      </div>
    </MobileShell>
  );
};
