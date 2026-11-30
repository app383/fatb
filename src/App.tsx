import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Baby,
  BookOpen,
  CalendarHeart,
  Camera,
  CheckSquare,
  ClipboardList,
  CreditCard,
  Footprints,
  Globe,
  Heart,
  Home,
  LayoutGrid,
  LogOut,
  MessageSquareHeart,
  ReceiptText,
  Settings,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react';
import type { PrimaryTabId, RouteId } from './types/app';
import { useAppStore } from './store/useAppStore';
import { getLeatherStyle } from './lib/themes';
import { calculatePregnancyStatus } from './lib/pregnancy';
import { t } from './lib/i18n';
import {
  FBMonogramEmblem,
  ModalSheet,
  OfflineAssistantSheet,
  PinKeypad,
  ToastHost,
} from './components/BrandEmblem';
import { LandingAndAuth } from './screens/LandingAndAuth';
import { HomeScreen } from './screens/HomeScreen';
import { PlanScreen } from './screens/PlanScreen';
import { PregnantScreen } from './screens/PregnantScreen';
import { JournalScreen } from './screens/JournalScreen';
import { ExpensesScreen } from './screens/ExpensesScreen';
import {
  MedicationSafetyScreen,
  WalletScreen,
  WeekViewerScreen,
} from './screens/WeekAndWalletScreens';
import {
  BabyNamesScreen,
  BumpPhotoScreen,
  ContractionTimerScreen,
  KickCounterScreen,
  NewbornScreen,
  NotebookScreen,
  PregnancyToolsScreen,
} from './screens/ToolsAndCareScreens';
import { SettingsScreen } from './screens/SettingsScreen';

const PRIMARY_TABS: Array<{
  id: PrimaryTabId;
  labelKey: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'today', labelKey: 'tabToday', icon: Home },
  { id: 'checklist', labelKey: 'tabPlan', icon: CheckSquare },
  { id: 'pregnant', labelKey: 'tabPregnant', icon: CalendarHeart },
  { id: 'log', labelKey: 'tabJournal', icon: ClipboardList },
  { id: 'expenses', labelKey: 'tabExpenses', icon: ReceiptText },
];

export default function App() {
  const store = useAppStore();
  const {
    lang,
    leatherTheme,
    session,
    activePartner,
    appLockPin,
    appLocked,
    data,
    toasts,
    toggleLang,
    setSession,
    setAppLocked,
    updateData,
    showToast,
    dismissToast,
  } = store;

  const [route, setRoute] = useState<RouteId>('today');
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const status = useMemo(() => calculatePregnancyStatus(data.profile.dueDate), [data.profile.dueDate]);
  const [selectedWeek, setSelectedWeek] = useState<number>(status.weeks);

  const leather = getLeatherStyle(leatherTheme);
  const isPrimaryTab = PRIMARY_TABS.some((tab) => tab.id === route);

  const navigate = (next: RouteId) => {
    setRoute(next);
    setSectionsOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openWeek = (weekNum: number) => {
    setSelectedWeek(weekNum);
    navigate('week');
  };

  // Public F&B Espresso Entry Flow (Landing -> Sign-In with 3-email allowlist)
  if (!session) {
    return (
      <>
        <LandingAndAuth
          lang={lang}
          onToggleLang={toggleLang}
          onAuthenticated={(newSession) => {
            setSession(newSession);
            setRoute('today');
            showToast(
              lang === 'fr'
                ? `Bienvenue ${newSession.displayName} · Espace Fatou & Bala`
                : `Welcome ${newSession.displayName} · Fatou & Bala Space`,
              'success',
            );
          }}
        />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Optional Device App Lock Overlay
  if (appLocked && appLockPin) {
    return (
      <div className="min-h-screen w-full bg-background flex items-center justify-center p-5">
        <div className="card-soft p-6 w-full max-w-sm">
          <PinKeypad
            title={lang === 'fr' ? 'Maman & Bébé verrouillé' : 'Maman & Bébé Locked'}
            subtitle={
              lang === 'fr'
                ? 'Saisissez votre code PIN à 4 chiffres pour reprendre.'
                : 'Enter your 4-digit app lock PIN to continue.'
            }
            expectedPin={appLockPin}
            lang={lang}
            onSuccess={() => setAppLocked(false)}
          />
        </div>
      </div>
    );
  }

  const sectionItems: Array<{
    id: RouteId;
    labelKey: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'week', labelKey: 'secWeek', icon: Baby },
    { id: 'wallet', labelKey: 'secWallet', icon: CreditCard },
    { id: 'medication-safety', labelKey: 'secMedSafety', icon: ShieldCheck },
    { id: 'bump', labelKey: 'secBump', icon: Camera },
    { id: 'kicks', labelKey: 'secKicks', icon: Footprints },
    { id: 'contractions', labelKey: 'secContractions', icon: Timer },
    { id: 'notebook', labelKey: 'secNotebook', icon: BookOpen },
    { id: 'newborn', labelKey: 'secNewborn', icon: MessageSquareHeart },
    { id: 'baby-names', labelKey: 'secBabyNames', icon: Heart },
    { id: 'tools', labelKey: 'secTools', icon: Wrench },
    { id: 'settings', labelKey: 'secSettings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Synchronized Leather Top Header Bar (compact 56px, stitched bottom edge) */}
      <header
        className="sticky top-0 z-30 h-14 relative leather-bar overflow-hidden border-b-2 border-dashed"
        style={{
          backgroundImage: leather.gradientVar,
          borderBottomColor: leather.stitchVar,
          color: 'var(--leather-text)',
        }}
      >
        <div className="h-full max-w-5xl mx-auto px-3.5 sm:px-6 flex items-center justify-between gap-2">
          {/* Left: Back button (on secondary screens) OR F&B Brand Wordmark */}
          <div className="flex items-center gap-2 min-w-0">
            {!isPrimaryTab ? (
              <button
                type="button"
                onClick={() => navigate('today')}
                aria-label={t(lang, 'backToLanding')}
                className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('today')}
                className="flex items-center gap-2 min-w-0 cursor-pointer"
              >
                <FBMonogramEmblem size={34} />
                <div className="text-left min-w-0">
                  <div className="font-display text-base font-semibold leading-none truncate">
                    Maman &amp; Bébé
                  </div>
                  <div
                    className="text-[10px] font-semibold tracking-wide truncate mt-0.5"
                    style={{ color: 'var(--leather-subtitle)' }}
                  >
                    F&amp;B · {activePartner === 'fatou' ? 'Fatou' : 'Bala'}
                  </div>
                </div>
              </button>
            )}
            {!isPrimaryTab && (
              <span className="font-display text-base font-semibold truncate">
                {t(
                  lang,
                  sectionItems.find((s) => s.id === route)?.labelKey ?? 'brandTitle',
                )}
              </span>
            )}
          </div>

          {/* Right Controls: Offline Local Assistant + FR/EN Toggle + Sections Menu */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              aria-label={t(lang, 'assistantTitle')}
              title={t(lang, 'assistantTitle')}
              className="min-h-[44px] min-w-[44px] sm:px-3 rounded-xl hover:bg-black/5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline whitespace-nowrap">
                {lang === 'fr' ? 'Guide local' : 'Local Guide'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle language"
              className="min-h-[44px] px-2.5 rounded-xl hover:bg-black/5 inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang}
            </button>

            <button
              type="button"
              onClick={() => setSectionsOpen(true)}
              aria-label={t(lang, 'sectionsTitle')}
              className="min-h-[44px] min-w-[44px] sm:px-3 rounded-xl hover:bg-black/5 inline-flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline whitespace-nowrap">
                {lang === 'fr' ? 'Menu' : 'Sections'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Main Content Canvas (responsive max-w-5xl desktop, full-bleed touch mobile) */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24">
        {route === 'today' && (
          <HomeScreen store={store} onNavigate={navigate} onOpenWeek={openWeek} />
        )}
        {route === 'checklist' && <PlanScreen store={store} />}
        {route === 'pregnant' && <PregnantScreen store={store} onNavigate={navigate} />}
        {route === 'log' && <JournalScreen store={store} />}
        {route === 'expenses' && <ExpensesScreen store={store} />}
        {route === 'week' && (
          <WeekViewerScreen
            store={store}
            selectedWeek={selectedWeek}
            onSelectWeek={setSelectedWeek}
          />
        )}
        {route === 'wallet' && <WalletScreen store={store} />}
        {route === 'medication-safety' && <MedicationSafetyScreen store={store} />}
        {route === 'bump' && <BumpPhotoScreen store={store} />}
        {route === 'kicks' && <KickCounterScreen store={store} />}
        {route === 'contractions' && <ContractionTimerScreen store={store} />}
        {route === 'notebook' && <NotebookScreen store={store} />}
        {route === 'newborn' && <NewbornScreen store={store} />}
        {route === 'baby-names' && <BabyNamesScreen store={store} />}
        {route === 'tools' && <PregnancyToolsScreen store={store} onNavigate={navigate} />}
        {route === 'settings' && <SettingsScreen store={store} />}
      </main>

      {/* Synchronized Leather Fixed 5-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-30 safe-bottom leather-bar overflow-hidden border-t-2 border-dashed"
        style={{
          backgroundImage: leather.gradientVar,
          borderTopColor: leather.stitchVar,
          color: 'var(--leather-text)',
        }}
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-16 px-1">
          {PRIMARY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.id)}
                className="flex flex-col items-center justify-center gap-0.5 rounded-xl mx-0.5 my-1 transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--leather-active)' : 'transparent',
                }}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.3]' : 'stroke-[1.8] opacity-75'}`} />
                <span
                  className={`text-[10px] sm:text-[11px] tracking-tight whitespace-nowrap ${
                    active ? 'font-bold' : 'font-medium opacity-80'
                  }`}
                >
                  {t(lang, tab.labelKey)}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sections & Tools Menu Drawer */}
      <ModalSheet
        open={sectionsOpen}
        onClose={() => setSectionsOpen(false)}
        title={t(lang, 'sectionsTitle')}
        subtitle={`${t(lang, 'brandSubtitle')} · ${status.weeks}${lang === 'fr' ? ' SA' : 'w'}+${status.days}${lang === 'fr' ? 'j' : 'd'}`}
      >
        <div className="grid grid-cols-2 gap-2.5">
          {sectionItems.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[52px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-soft'
                    : 'bg-surface border-border text-foreground hover:bg-muted'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? '' : 'text-primary'}`} />
                <span className="text-xs font-semibold leading-tight">
                  {t(lang, item.labelKey)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-border/75 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground truncate">{session.email}</span>
          <button
            type="button"
            onClick={() => {
              setSectionsOpen(false);
              setSession(null);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-alert-container text-alert text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t(lang, 'signOut')}
          </button>
        </div>
      </ModalSheet>

      {/* Offline Local Rule-Based Assistant Sheet (Zero external AI) */}
      <OfflineAssistantSheet
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        lang={lang}
        onSaveNote={(title, content) => {
          updateData((d) => ({
            ...d,
            notes: [
              {
                id: `note-${Date.now()}`,
                title,
                content,
                category: 'assistant',
                pinned: false,
                createdAt: new Date().toISOString(),
                author: activePartner,
              },
              ...d.notes,
            ],
          }));
          showToast(t(lang, 'savedToNotebook'), 'success');
        }}
      />

      {/* Non-intrusive Toast Host */}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
