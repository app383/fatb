import { localize, useLang, tr } from "@/lib/i18n";
import { Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { usePregnancy } from "@/hooks/use-profile";

function appUrl() {
  return typeof window === "undefined" ? "" : window.location.origin;
}

async function shareText(text: string, title: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return;
    } catch {
      return;
    }
  }
  await navigator.clipboard.writeText(text);
  toast.success(localize("Message copié — collez-le dans votre messagerie"));
}

export function ShareDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  useLang();
  const { momName, dadName, week } = usePregnancy();
  const url = appUrl();
  const items = [
    { emoji: "💑", title: `Inviter Papa ${dadName}`, subtitle: "Accès conjoint aux rendez-vous, contractions et prénoms", msg: `Coucou ${dadName} ❤️ ! Rejoins notre espace couple sur notre application Maman & Bébé pour suivre la grossesse ensemble, chronométrer les contractions et choisir nos prénoms préférés :\n${url}` },
    { emoji: "👨‍👩‍👧", title: "Partager avec la Famille", subtitle: "Partager l'avancée de la grossesse avec les grands-parents", msg: `✨ Nous partageons avec vous notre aventure de grossesse pour bébé (${momName} & ${dadName}) ! Vous pouvez découvrir l'application ici :\n${url}` },
    { emoji: "👶", title: `Partager l'Étape de la Semaine ${week}`, subtitle: `Semaine ${week} sur 40 • Évolution de bébé`, msg: `🌸 Bilan Semaine ${week} sur 40 : Bébé grandit à merveille ! Suivez nos étapes sur Maman & Bébé :\n${url}` },
  ];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{tr("Partager l'Application")}</DialogTitle>
          <DialogDescription>{tr("Lien Public &amp; Invitation Famille")}</DialogDescription>
        </DialogHeader>
        <div className="rounded-2xl bg-muted p-3">
          <p className="text-xs font-bold text-muted-foreground">{tr("URL de votre App")}</p>
          <p className="mt-1 break-all text-sm font-semibold text-primary">{localize(url)}</p>
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success(localize("Lien copié dans le presse-papiers !")))}>
              <Copy /> {tr("Copier")}</Button>
            <Button size="sm" onClick={() => shareText(`👶 Suivez notre grossesse sur Maman & Bébé (${momName} & ${dadName}) !\nLien : ${url}`, "Partager Maman & Bébé")}>
              <Send /> {tr("Envoyer")}</Button>
          </div>
        </div>
        <p className="text-xs font-bold text-muted-foreground">{tr("Messages Prêts à Envoyer")}</p>
        <div className="space-y-2">
          {items.map((it) => (
            <button key={it.title} onClick={() => shareText(it.msg, it.title)} className="card-soft flex w-full items-center gap-3 p-3 text-left hover:border-primary/40">
              <span className="text-2xl">{localize(it.emoji)}</span>
              <span>
                <span className="block text-sm font-bold">{localize(it.title)}</span>
                <span className="block text-xs text-muted-foreground">{localize(it.subtitle)}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="rounded-xl bg-accent p-2.5 text-xs text-muted-foreground">{tr("💡 Vos proches ouvrent ce lien depuis n'importe quel smartphone, tablette ou ordinateur. Ils devront créer leur propre compte.")}</p>
      </DialogContent>
    </Dialog>
  );
}
