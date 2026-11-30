import { useCallback, useEffect, useState } from 'react';
import type {
  Appointment,
  ArchivedIvfRecord,
  BabyName,
  BumpPhoto,
  ChecklistItem,
  ContractionItem,
  DailyLogEntry,
  ExpenseItem,
  HouseholdProfile,
  KickSession,
  Language,
  LeatherThemeId,
  MedicalContact,
  NewbornEvent,
  NoteItem,
  PaletteId,
  PartnerId,
  SharedMedication,
  ShoppingItem,
  ToastMessage,
  UserSession,
  WalletCard,
} from '../types/app';
import {
  DEFAULT_PROFILE,
  SEED_APPOINTMENTS,
  SEED_BABY_NAMES,
  SEED_BUMP_PHOTOS,
  SEED_CHECKLIST,
  SEED_CONTACTS,
  SEED_EXPENSES,
  SEED_IVF_ARCHIVE,
  SEED_KICKS,
  SEED_LOGS,
  SEED_MEDICATIONS,
  SEED_NEWBORN_EVENTS,
  SEED_NOTES,
  SEED_SHOPPING,
  SEED_WALLET_CARDS,
} from '../data/seedData';
import { DEFAULT_WALLET_ID_PIN } from '../lib/allowlist';
import { todayYmd } from '../lib/i18n';

const STORAGE_KEY = 'maman_bebe_fb_state_v3';

export interface PersistedAppData {
  profile: HouseholdProfile;
  medications: SharedMedication[];
  contacts: MedicalContact[];
  appointments: Appointment[];
  checklist: ChecklistItem[];
  shopping: ShoppingItem[];
  logs: DailyLogEntry[];
  expenses: ExpenseItem[];
  walletCards: WalletCard[];
  bumpPhotos: BumpPhoto[];
  notes: NoteItem[];
  kicks: KickSession[];
  contractions: ContractionItem[];
  newbornEvents: NewbornEvent[];
  babyNames: BabyName[];
  ivfArchive: ArchivedIvfRecord[];
  weeklyReminderOptIn: boolean;
  refillReminderOptIn: boolean;
}

interface StoredEnvelope {
  lang: Language;
  palette: PaletteId;
  leatherTheme: LeatherThemeId;
  session: UserSession | null;
  walletIdPin: string;
  appLockPin: string | null;
  data: PersistedAppData;
}

function createInitialData(): PersistedAppData {
  return {
    profile: DEFAULT_PROFILE,
    medications: SEED_MEDICATIONS,
    contacts: SEED_CONTACTS,
    appointments: SEED_APPOINTMENTS,
    checklist: SEED_CHECKLIST,
    shopping: SEED_SHOPPING,
    logs: SEED_LOGS,
    expenses: SEED_EXPENSES,
    walletCards: SEED_WALLET_CARDS,
    bumpPhotos: SEED_BUMP_PHOTOS,
    notes: SEED_NOTES,
    kicks: SEED_KICKS,
    contractions: [],
    newbornEvents: SEED_NEWBORN_EVENTS,
    babyNames: SEED_BABY_NAMES,
    ivfArchive: SEED_IVF_ARCHIVE,
    weeklyReminderOptIn: true,
    refillReminderOptIn: true,
  };
}

const LEGACY_EXPENSE_CATEGORY_MAP: Record<string, ExpenseItem['category']> = {
  medical: 'medical_bills',
  pharmacy: 'medication_prescriptions',
  lab: 'copayments_consultations',
  hospital: 'maternity_hospital',
  baby: 'baby_equipment',
  medication_prescriptions: 'medication_prescriptions',
  copayments_consultations: 'copayments_consultations',
  medical_bills: 'medical_bills',
  maternity_hospital: 'maternity_hospital',
  baby_equipment: 'baby_equipment',
  clothing_care: 'clothing_care',
  other: 'other',
};

function loadInitialEnvelope(): StoredEnvelope {
  const fallback: StoredEnvelope = {
    lang: 'fr',
    palette: 'WARM_CREAM',
    leatherTheme: 'ivory',
    session: null,
    walletIdPin: '1998',
    appLockPin: '1998',
    data: createInitialData(),
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredEnvelope>;
    const mergedData: PersistedAppData = {
      ...createInitialData(),
      ...(parsed.data ?? {}),
    };
    mergedData.expenses = (mergedData.expenses ?? []).map((exp) => ({
      ...exp,
      category: LEGACY_EXPENSE_CATEGORY_MAP[exp.category] ?? 'other',
    }));
    return {
      lang: parsed.lang === 'en' ? 'en' : 'fr',
      palette: parsed.palette ?? 'WARM_CREAM',
      leatherTheme: parsed.leatherTheme ?? 'ivory',
      session: parsed.session ?? null,
      walletIdPin: parsed.walletIdPin ?? '1998',
      appLockPin: parsed.appLockPin ?? '1998',
      data: mergedData,
    };
  } catch {
    return fallback;
  }
}

export function useAppStore() {
  const [envelope, setEnvelope] = useState<StoredEnvelope>(loadInitialEnvelope);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [appLocked, setAppLocked] = useState<boolean>(() => {
    const initial = loadInitialEnvelope();
    return Boolean(initial.session && initial.appLockPin);
  });

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    } catch {
      // Ignore quota exceeded gracefully
    }
  }, [envelope]);

  // Sync <html data-palette> and lang attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-palette', envelope.palette);
    document.documentElement.setAttribute('lang', envelope.lang);
  }, [envelope.palette, envelope.lang]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'default') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const setLang = useCallback((lang: Language) => {
    setEnvelope((prev) => ({ ...prev, lang }));
  }, []);

  const toggleLang = useCallback(() => {
    setEnvelope((prev) => ({ ...prev, lang: prev.lang === 'fr' ? 'en' : 'fr' }));
  }, []);

  const setPalette = useCallback((palette: PaletteId) => {
    setEnvelope((prev) => ({ ...prev, palette }));
  }, []);

  const setLeatherTheme = useCallback((leatherTheme: LeatherThemeId) => {
    setEnvelope((prev) => ({ ...prev, leatherTheme }));
  }, []);

  const setSession = useCallback((session: UserSession | null) => {
    setEnvelope((prev) => ({ ...prev, session }));
    if (!session) setAppLocked(false);
  }, []);

  const switchActivePartner = useCallback(
    (partnerId: PartnerId) => {
      setEnvelope((prev) => {
        if (!prev.session) return prev;
        return {
          ...prev,
          session: {
            ...prev.session,
            partnerId,
            displayName: partnerId === 'fatou' ? 'Fatou' : 'Bala',
            email: partnerId === 'fatou' ? 'bala1fatou@gmail.com' : '410bala@gmail.com',
            roleLabelFr: partnerId === 'fatou' ? 'Propriétaire principale' : 'Partenaire synchronisé',
            roleLabelEn: partnerId === 'fatou' ? 'Primary Space Owner' : 'Linked Partner',
          },
        };
      });
    },
    [],
  );

  const setWalletIdPin = useCallback((pin: string) => {
    setEnvelope((prev) => ({ ...prev, walletIdPin: pin }));
  }, []);

  const setAppLockPin = useCallback((pin: string | null) => {
    setEnvelope((prev) => ({ ...prev, appLockPin: pin }));
    if (!pin) setAppLocked(false);
  }, []);

  const updateData = useCallback((updater: (prev: PersistedAppData) => PersistedAppData) => {
    setEnvelope((prev) => ({ ...prev, data: updater(prev.data) }));
  }, []);

  const activePartner: PartnerId = envelope.session?.partnerId ?? 'fatou';

  const toggleMedicationToday = useCallback(
    (medId: string) => {
      const today = todayYmd();
      updateData((d) => ({
        ...d,
        medications: d.medications.map((m) => {
          if (m.id !== medId) return m;
          const alreadyChecked = m.checkedDate === today;
          return {
            ...m,
            checkedDate: alreadyChecked ? undefined : today,
            checkedBy: alreadyChecked ? undefined : activePartner,
            checkedAt: alreadyChecked ? undefined : new Date().toISOString(),
          };
        }),
      }));
    },
    [activePartner, updateData],
  );

  const restoreData = useCallback((restored: PersistedAppData) => {
    setEnvelope((prev) => ({
      ...prev,
      data: { ...createInitialData(), ...restored },
    }));
  }, []);

  return {
    lang: envelope.lang,
    palette: envelope.palette,
    leatherTheme: envelope.leatherTheme,
    session: envelope.session,
    activePartner,
    walletIdPin: envelope.walletIdPin,
    appLockPin: envelope.appLockPin,
    appLocked,
    setAppLocked,
    data: envelope.data,
    toasts,
    showToast,
    dismissToast,
    setLang,
    toggleLang,
    setPalette,
    setLeatherTheme,
    setSession,
    switchActivePartner,
    setWalletIdPin,
    setAppLockPin,
    updateData,
    toggleMedicationToday,
    restoreData,
  };
}

export type AppStore = ReturnType<typeof useAppStore>;
