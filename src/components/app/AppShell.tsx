import { useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { LayoutGrid, Search, Share2, Palette, Check } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useLeatherTheme, LEATHER_THEMES } from "@/hooks/useLeatherTheme";
import logo from "@/assets/fb_logo_circle.webp";
import { PRIMARY_NAV, ALL_SECTIONS } from "@/lib/nav";
import { usePregnancy, useProfile } from "@/hooks/use-profile";
import { seedDefaultsOnce } from "@/lib/seed-defaults";
import { claimLegacyData } from "@/lib/legacy.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ShareDialog } from "@/components/app/ShareDialog";
import { LocalPregnancyAssistant } from "@/components/assistant/LocalPregnancyAssistant";
import { PinGate } from "@/components/app/PinGate";
import { ProfileAvatar } from "@/components/app/ProfileAvatar";
import { Button } from "@/components/ui/button";
import { ReminderRuntime } from "@/components/tools/ReminderRuntime";
import { cn } from "@/lib/utils";
import { LiveSyncProvider, useSyncStatus } from "@/hooks/use-live-sync";
import { useSpace } from "@/hooks/use-space";
import { useOfflineCache } from "@/hooks/use-offline-cache";
import { tr, useLang, setLang, localize } from "@/lib/i18n";

const SYNC_LABEL = { live: "Synchronisé", connecting: "Connexion…", offline: "Hors ligne" } as const;

function SyncBadge({ color }: { color: string }) {
  useLang();
  const status = useSyncStatus();
  return (
    <span role="status" aria-live="polite" style={{ color }} className="inline-flex items-center gap-1 text-[11px]" title={tr("Vos données se synchronisent sur tous les appareils connectés à ce compte")}>
      <span className={cn("size-1.5 rounded-full", status === "live" ? "bg-success" : status === "offline" ? "bg-destructive" : "animate-pulse-soft bg-rose-gold/50")} />
      {tr(SYNC_LABEL[status])}
    </span>
  );
}

export function AppShell() {
  const { data: profile } = useProfile();
  const { data: space } = useSpace();
  const { week } = usePregnancy();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const lang = useLang();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Apply the chosen palette to the whole page.
  useEffect(() => {
    document.documentElement.dataset["palette"] = profile?.selected_design_color ?? "WARM_CREAM";
  }, [profile?.selected_design_color]);

  // First login: attach any records imported from the Android app, otherwise add starter data.
  const claim = useServerFn(claimLegacyData);
  const [claimChecked, setClaimChecked] = useState(false);
  useEffect(() => {
    if (!navigator.onLine || !profile || !space || profile.seeded_defaults || claimChecked) return;
    setClaimChecked(true);
    (async () => {
      // A linked partner works in the owner's space: never claim or seed into it from here.
      if (space.isMember) return;
      const res = await claim().catch(() => ({ claimed: false }));
      if (res.claimed) {
        toast.success(tr("Vos données de l'application Android ont été retrouvées 💛"));
        qc.invalidateQueries();
        return;
      }
      if (await seedDefaultsOnce(profile.user_id, week)) qc.invalidateQueries();
    })();
  }, [profile, space, week, qc, claim, claimChecked]);

  useEffect(() => setMenuOpen(false), [pathname]);
  useOfflineCache(space?.ownerId);
  const leather = useLeatherTheme();
  const lt = leather.theme;
  const iconBtn = "grid size-9 shrink-0 place-items-center rounded-full p-0 transition sm:size-10 hover:bg-[var(--leather-active)]";

  return (
    <PinGate>
      <LiveSyncProvider ownerId={space?.ownerId}>
      <ReminderRuntime />
      <div className="min-h-dvh bg-background">
        <header
          className="sticky top-0 z-30 border-b-2 border-dashed leather-bar"
          style={{ ...leather.style, borderColor: lt.stitch }}
        >
          <div className="mx-auto flex h-[72px] max-w-3xl items-center gap-1 px-3 sm:gap-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
              <Link to="/today" aria-label={tr("Accueil")} className="shrink-0">
                <img src={logo} alt={tr("F&B · Compagnon de Grossesse")} width={58} height={58} className="size-12 shrink-0 sm:size-[58px] rounded-full object-cover shadow-md ring-2 ring-rose-gold-soft" />
              </Link>
              <div className="flex min-w-0 flex-col gap-0.5 leading-tight">
                <Link to="/week" className="whitespace-nowrap font-display text-xs font-semibold sm:text-[15px]" style={{ color: lt.text }}>
                  {tr("Semaine")} {localize(week)}
                </Link>
                <SyncBadge color={lt.subtitle} />
              </div>
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-0 sm:gap-1" style={{ color: lt.subtitle }}>
              <Popover>
                <PopoverTrigger aria-label={tr("Palette de couleurs")} className={iconBtn}>
                  <Palette className="size-5" />
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 bg-card shadow-lg">
                  <p className="mb-3 text-sm font-bold">{tr("Palette de couleurs")}</p>
                  <div className="grid grid-cols-5 gap-2">
                    {LEATHER_THEMES.map((t) => (
                      <Button variant="ghost"
                        key={t.id}
                        onClick={() => leather.setTheme(t.id)}
                        aria-label={tr(t.name)}
                        aria-pressed={t.id === lt.id}
                        className="h-auto flex-col gap-1 px-0 py-1"
                      >
                        <span
                          className="grid size-10 place-items-center rounded-full border-2 border-dashed shadow-sm"
                          style={{ background: t.gradient, backgroundColor: t.baseColor, borderColor: t.stitch, color: t.text }}
                        >
                          {localize(t.id === lt.id && <Check className="size-4" />)}
                        </span>
                        <span className="text-center text-[9.5px] leading-tight text-muted-foreground">{tr(t.name)}</span>
                      </Button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
              <Button variant="ghost" onClick={() => setLang(lang === "fr" ? "en" : "fr")} aria-label={localize(lang === "fr" ? "Switch to English" : "Passer en français")} className={cn(iconBtn, "text-xs font-bold")}>{localize(lang === "fr" ? "EN" : "FR")}</Button>
              <LocalPregnancyAssistant triggerClassName={iconBtn} />
              <Button variant="ghost" onClick={() => setShareOpen(true)} aria-label={tr("Partager l'application")} className={iconBtn}>
                <Share2 className="size-5" />
              </Button>
              <Button variant="ghost" onClick={() => setMenuOpen(true)} aria-label={tr("Toutes les rubriques")} className={iconBtn}>
                <LayoutGrid className="size-5" />
              </Button>
              <Link to="/settings" aria-label={tr("Mon profil")} className="ml-1">
                <ProfileAvatar size={36} />
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-4 pb-28 pt-4">
          <Outlet />
        </main>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-dashed leather-bar safe-bottom" style={{ ...leather.style, borderColor: lt.stitch }} aria-label={tr("Navigation principale")}>
          <div className="mx-auto flex max-w-3xl items-stretch justify-around px-1.5 py-1.5">
            {PRIMARY_NAV.map((item) => {
              const active = pathname === item.to || pathname.startsWith(item.to + "/");
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} className="flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl">
                  <span className="grid place-items-center rounded-xl px-3 py-1 transition" style={{ color: active ? lt.text : lt.subtitle, background: active ? "var(--leather-active)" : undefined }}>
                    <Icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                  </span>
                  <span className={cn("text-[10.5px]", active ? "font-bold" : "font-medium")} style={{ color: active ? lt.text : lt.subtitle }}>{tr(item.label)}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
            <SheetHeader>
              <SheetTitle className="font-display text-xl">{tr("Toutes les rubriques")}</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-2 gap-2.5 p-4 pt-0 sm:grid-cols-3">
              {[...PRIMARY_NAV, ...ALL_SECTIONS, { to: "/pregnancy-tools", label: tr("Outils de grossesse", "Pregnancy tools"), icon: LayoutGrid, description: "" }, { to: "/search", label: tr("Recherche intelligente", "Smart search"), icon: Search, description: "" }].map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.to} to={item.to} className="card-soft flex items-center gap-3 p-3 transition hover:border-primary/40">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{tr(item.label)}</span>
                      {localize(item.description && <span className="block truncate text-xs text-muted-foreground">{tr(item.description)}</span>)}
                    </span>
                  </Link>
                );
              })}
            </div>
          </SheetContent>
        </Sheet>
        <ShareDialog open={shareOpen} onOpenChange={setShareOpen} />
      </div>
      </LiveSyncProvider>
    </PinGate>
  );
}
