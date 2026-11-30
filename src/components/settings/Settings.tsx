import { WalletPinSettings } from "@/components/wallet/WalletPin";
import { ArchivedIvfSteps } from "@/components/settings/ArchivedIvfSteps";
import { useState } from "react";
import type { ReactNode } from "react";
import { usePregnancy, useUpdateProfile, transferUpdate, dueDateUpdate } from "@/hooks/use-profile";
import { uploadMedia, useMediaUrl } from "@/lib/storage";
import { toIsoDate } from "@/lib/pregnancy";
import { SIZE_THEMES } from "@/lib/content/weeks";
import { setPin, clearPin, isPinEnabled } from "@/lib/pin";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { BackupRestore } from "./BackupRestore";
import { ExportData } from "./exports";
import { PartnerSharing } from "@/components/partner/PartnerSharing";
import { useSpace } from "@/hooks/use-space";
import { tr, useLang, setLang, localize } from "@/lib/i18n";
const palettes = [
 ["LIGHT_CARAMEL", "Caramel Clair", "#B57E4C"], ["MINT_SAGE", "Sauge Menthe", "#4A8B71"], ["SKY_BLUE", "Bleu Ciel", "#4A88B8"], ["LAVENDER_MIST", "Brume Lavande", "#7B68A6"], ["WARM_CREAM", "Crème Chaude", "#9C7552"], ["PEACH_BLOSSOM", "Fleur de Pêcher", "#C97556"], ["LEMON_CHIFFON", "Mousseline Citron", "#9B8734"], ["SOFT_LILAC", "Lilas Doux", "#946B9E"], ["AQUA_BREEZE", "Brise Aqua", "#3E8E93"], ["SAND_BEIGE", "Beige Sable", "#8C765A"],
] as const;
const titleColors = [["Expresso Intense", "#2D1B10"], ["Caramel Doux", "#9E5727"], ["Brun Cognac", "#7A3E15"], ["Terracotta", "#C86D51"], ["Olive Forêt", "#4A5D4E"]] as const;
function Section({ title, children }: { title: string; children: ReactNode }) {
  useLang(); return <section className="card-soft space-y-4 p-5"><h2 className="text-xl">{localize(title)}</h2>{localize(children)}</section>; }
function AccountEmail({ fallback }: { fallback: string }) {
  useLang(); const { data } = useSpace(); return <p className="break-all text-sm text-muted-foreground">{localize(data?.email || fallback)}</p>; }
function Field({ label, children }: { label: string; children: ReactNode }) {
  useLang(); return <label className="grid gap-2 text-sm font-medium">{tr(label)}{localize(children)}</label>; }
export function Settings() {
  useLang();
 const p = usePregnancy();
 if (!p.profile) return <div className="h-64 animate-pulse rounded-3xl bg-muted" aria-label={tr("Chargement des réglages")} />;
 return <SettingsForm key={p.profile.user_id} />;
}
function SettingsForm() {
 const lang = useLang();
 const p = usePregnancy(); const profile = p.profile!; const update = useUpdateProfile(tr("Préférences enregistrées"));
 const [name, setName] = useState(p.momName); const [father, setFather] = useState(p.dadName); const [age, setAge] = useState(String(profile.profile_age ?? ""));
 const [titleColor, setTitleColor] = useState(profile.title_color_hex ?? "#2D1B10");
 const photo = useMediaUrl(profile.profile_photo_path); const [uploading, setUploading] = useState(false);
 const [mode, setMode] = useState("transfer"); const [transfer, setTransfer] = useState(toIsoDate(p.transfer)); const [due, setDue] = useState(toIsoDate(p.due)); const [embryo, setEmbryo] = useState(p.embryoAge);
 const [locked, setLocked] = useState(isPinEnabled); const [pin, setPinInput] = useState(""); const [confirm, setConfirm] = useState(""); const [pinBusy, setPinBusy] = useState(false);
 const [permission, setPermission] = useState<NotificationPermission | "unavailable">(() => typeof Notification === "undefined" ? "unavailable" : Notification.permission);
 async function photoUpload(file: File) {
   if (!file.type.startsWith("image/")) { toast.error(tr("Choisissez une image")); return; }
   setUploading(true);
   try { const path = await uploadMedia(file, "profile"); await update.mutateAsync({ profile_photo_path: path }); } catch { toast.error(tr("Impossible d’enregistrer la photo")); } finally { setUploading(false); }
 }
 async function savePin() {
   if (!/^\d{4}$/.test(pin) || pin !== confirm) { toast.error(tr("Entrez 4 chiffres identiques dans les deux champs")); return; }
   setPinBusy(true); try { await setPin(pin); setLocked(true); setPinInput(""); setConfirm(""); toast.success(localize("Code PIN enregistré")); } catch { toast.error(localize("Impossible d’enregistrer le code PIN")); } finally { setPinBusy(false); }
 }
 return <div className="space-y-5 pb-8">
 <Section title={tr("Profil & Style de Maman")}><form className="space-y-4" onSubmit={e => { e.preventDefault(); if (!name.trim() || !father.trim() || (age && (!/^\d+$/.test(age) || +age < 1 || +age > 120))) { toast.error(tr("Vérifiez les noms et l’âge")); return; } update.mutate({ profile_name: name.trim(), father_name: father.trim(), profile_age: age ? +age : profile.profile_age, title_color_hex: titleColor }); }}>
 <label className="mx-auto flex w-fit cursor-pointer flex-col items-center gap-2 text-sm text-primary"><span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-border bg-surface text-3xl">{localize(photo.data ? <img src={photo.data} alt={tr("Photo de profil")} className="h-full w-full object-cover" /> : name.slice(0, 1))}</span>{localize(uploading ? tr("Enregistrement…") : tr("Ajouter photo"))}<input className="sr-only" type="file" accept="image/*" disabled={uploading} onChange={e => { const file = e.target.files?.[0]; if (file) void photoUpload(file); e.target.value = ""; }} /></label>
 <Field label={tr("Nom de la Maman")}><Input value={name} onChange={e => setName(e.target.value)} required /></Field><Field label={tr("Nom du Papa")}><Input value={father} onChange={e => setFather(e.target.value)} required /></Field><Field label={tr("Âge de Maman (Années)")}><Input type="number" min="1" max="120" value={age} onChange={e => setAge(e.target.value)} /></Field>
 <fieldset className="space-y-2"><legend className="text-sm font-medium">{tr("Couleur du titre")}</legend><div className="flex flex-wrap gap-2">{titleColors.map(([label, hex]) => <button key={hex} type="button" aria-label={tr(label)} aria-pressed={titleColor === hex} className={`h-11 w-11 rounded-full border-4 ${titleColor === hex ? "border-primary" : "border-border"}`} style={{ backgroundColor: hex }} onClick={() => setTitleColor(hex)} />)}<input type="color" aria-label={tr("Couleur personnalisée du titre")} className="h-11 w-11 rounded border border-border" value={titleColor} onChange={e => setTitleColor(e.target.value)} /></div><p className="font-display text-xl" style={{ color: titleColor }}>{localize(name)}</p></fieldset><Button disabled={update.isPending}>{tr("Enregistrer le profil")}</Button></form></Section>
 <Section title={tr("Ma grossesse")}><form className="space-y-4" onSubmit={e => { e.preventDefault(); if (!embryo || embryo < 1 || embryo > 7 || !(mode === "transfer" ? transfer : due)) return; const values = mode === "transfer" ? transferUpdate(transfer, embryo) : { ...dueDateUpdate(due, embryo), embryo_age_days: embryo }; update.mutate(values); }}><Field label={tr("Calcul du terme")}><select className="min-h-11 rounded-xl border border-border bg-background px-3" value={mode} onChange={e => setMode(e.target.value)}><option value="transfer">{tr("Date de transfert FIV / TEC")}</option><option value="due">{tr("Date prévue d’accouchement")}</option></select></Field>{mode === "transfer" ? <Field label={tr("Date du transfert")}><Input type="date" value={transfer} onChange={e => setTransfer(e.target.value)} required /></Field> : <Field label={tr("Date prévue d’accouchement")}><Input type="date" value={due} onChange={e => setDue(e.target.value)} required /></Field>}<Field label={tr("Âge de l’embryon (jours)")}><Input type="number" min="1" max="7" required value={embryo} onChange={e => setEmbryo(Number(e.target.value))} /></Field><Button disabled={update.isPending}>{tr("Enregistrer le terme")}</Button></form>
 <div className="flex min-h-11 items-center justify-between gap-4"><label htmlFor="twins">{tr("Mode gémellaire")}</label><Switch id="twins" checked={p.isTwin} disabled={update.isPending} onCheckedChange={checked => update.mutate({ is_twin_mode: checked })} /></div>
 <Field label={tr("Comparaison de la taille de bébé")}><select className="min-h-11 rounded-xl border border-border bg-background px-3" value={p.sizeTheme} onChange={e => update.mutate({ selected_size_theme: e.target.value })}>{SIZE_THEMES.map(t => <option key={t.id} value={t.id}>{tr(t.label)}</option>)}</select></Field></Section>
 <Section title={tr("Palette de couleurs")}><div className="grid grid-cols-2 gap-2">{palettes.map(([id, label, hex]) => <button key={id} aria-pressed={profile.selected_design_color === id} disabled={update.isPending} onClick={() => update.mutate({ selected_design_color: id })} className={`flex min-h-14 items-center gap-2 rounded-2xl border p-3 text-left text-sm ${profile.selected_design_color === id ? "border-primary bg-accent" : "border-border bg-background"}`}><span className="h-7 w-7 shrink-0 rounded-full" style={{ backgroundColor: hex }} />{tr(label)}{localize(profile.selected_design_color === id && <span aria-hidden>✓</span>)}</button>)}</div></Section>
 <Section title={tr("Langue")}><Field label={tr("Langue de l’application")}><select className="min-h-11 rounded-xl border border-border bg-background px-3" value={lang} onChange={e => { setLang(e.target.value === "en" ? "en" : "fr"); update.mutate({ current_language: e.target.value }); }}><option value="fr">{tr("🇫🇷 Français")}</option><option value="en">{tr("🇺🇸 Anglais — English")}</option></select></Field></Section>
 <Section title={tr("Confidentialité & Sécurité")}><div className="flex min-h-11 items-center justify-between gap-4"><label htmlFor="pin-lock">{tr("Verrouillage par code PIN")}</label><Switch id="pin-lock" checked={locked} onCheckedChange={checked => { if (!checked) { clearPin(); setLocked(false); toast.success(tr("Verrouillage désactivé")); } else { setLocked(true); } }} /></div><p className="text-sm text-muted-foreground">{tr("Le code PIN protège l’accès sur ce navigateur uniquement.")}</p>{localize(locked && <form className="space-y-3" onSubmit={e => { e.preventDefault(); void savePin(); }}><Field label={tr("Entrez 4 chiffres")}><Input type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="new-password" value={pin} onChange={e => setPinInput(e.target.value.replace(/\D/g, ""))} required /></Field><Field label={tr("Confirmez les 4 chiffres")}><Input type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value.replace(/\D/g, ""))} required /></Field><Button disabled={pinBusy}>{tr("Enregistrer le Code PIN")}</Button>{localize(!isPinEnabled() && <p className="text-sm text-muted-foreground">{tr("Le verrouillage sera activé après l’enregistrement du code.")}</p>)}</form>)}<WalletPinSettings /></Section>
 <Section title={tr("Rappels Quotidiens")}><div className="flex items-center justify-between gap-4"><div><label htmlFor="notifications">{tr("Eau, compteur de coups & symptômes")}</label><p className="mt-1 text-sm text-muted-foreground">{tr("Autorisation des notifications de ce navigateur. Aucun rappel automatique n’est planifié sur le web.")}</p></div><Switch id="notifications" checked={permission === "granted"} disabled={permission === "unavailable"} onCheckedChange={async checked => { if (!checked) { toast.info(tr("Désactivez les notifications dans les paramètres de votre navigateur.")); return; } try { const status = await Notification.requestPermission(); setPermission(status); if (status === "denied") toast.info(tr("Notifications bloquées : vérifiez les paramètres du navigateur.")); } catch { toast.error(tr("Autorisation indisponible")); } }} /></div>{localize(permission === "unavailable" && <p className="text-sm text-muted-foreground">{tr("Notifications non disponibles sur ce navigateur.")}</p>)}</Section>
 <ArchivedIvfSteps />
 <BackupRestore />
 <Section title={tr("Mes données")}><p className="text-sm text-muted-foreground">{tr("Les exports contiennent vos données personnelles et médicales. Conservez-les dans un endroit sûr. Les fichiers multimédias ne sont pas inclus, seuls leurs chemins sont exportés.")}</p><ExportData /></Section>
 <Section title={tr("Health Connect")}><p className="text-sm text-muted-foreground">{tr("Health Connect est disponible uniquement sur Android — saisie manuelle ici.")}</p></Section>
 <Section title={tr("Suivi partagé en couple")}><PartnerSharing /></Section>
 <Section title={tr("Mon compte")}><AccountEmail fallback={profile.email} /><Button variant="alert" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) { toast.error(tr("Déconnexion impossible")); return; } window.location.href = "/auth"; }}>{tr("Se déconnecter")}</Button></Section>
 </div>;
}
