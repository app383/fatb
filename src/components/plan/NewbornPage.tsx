import { useLang, tr, localize } from "@/lib/i18n";
import { useState } from "react";
import { Baby, ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { usePregnancy } from "@/hooks/use-profile";

const steps = [
  {
    "title": "Les 2 premières heures (Golden Hour)",
    "subtitle": "La rencontre en salle de naissance",
    "bulletPoints": [
      "Peau-à-peau immédiat : Placez bébé nu contre la poitrine nue de Fatou (ou de Bala), recouvert d'une couverture chaude pour réguler sa température et son rythme cardiaque.",
      "Clampage tardif du cordon : Attendre 1 à 3 minutes après la naissance permet un transfert optimal des réserves de fer et de sang maternel.",
      "La première tétée d'accueil : Bébé rampe instinctivement vers le sein (breast crawl) pour recevoir les premières gouttes précieuses de colostrum, concentré en anticorps."
    ],
    "expertTip": "Conseil de sage-femme : Limitez les visites pendant ces 2 premières heures pour favoriser l'attachement et le démarrage serein de l'allaitement."
  },
  {
    "title": "Les premières 24 heures de vie",
    "subtitle": "Adaptation & surveillance en maternité",
    "bulletPoints": [
      "Émission du méconium : Les premières selles noires et épaisses de bébé doivent survenir dans les 24 premières heures, signe que le transit digestif fonctionne.",
      "Thermorégulation : Un nouveau-né se refroidit vite. Gardez-lui son bonnet et une brassière en laine pendant les premières 24 heures.",
      "Tétées fréquentes : Proposez le sein ou le biberon dès les premiers signes d'éveil (mouvements de succion, mains à la bouche), environ 8 à 12 fois par 24h."
    ],
    "expertTip": "Note pour Bala : Prenez le relais en peau-à-peau pour que Fatou puisse dormir et récupérer de l'accouchement."
  },
  {
    "title": "Alimentation & Roits après chaque repas",
    "subtitle": "Techniques de tétée, biberon et digestion",
    "bulletPoints": [
      "Bonne prise du sein : La bouche de bébé doit être grandement ouverte et englober une large part de l'aréole inférieure, les lèvres retroussées comme une ventouse.",
      "Biberon à l'horizontale (pacing) : Tenez le biberon presque à l'horizontale avec une tétine débit lent pour que bébé régule son rythme sans avaler trop d'air.",
      "Faire faire le rot : Maintenez bébé bien droit contre votre épaule ou assis sur vos genoux en soutenant son menton, tapotez doucement son dos de bas en haut pendant 5-10 minutes."
    ],
    "expertTip": "Astuce rots : Si bébé s'endort paisiblement sans roter et sans gémir, ne vous inquiétez pas, il n'a peut-être pas avalé d'air !"
  },
  {
    "title": "Soins du cordon ombilical",
    "subtitle": "Hygiène douce & séchage méticuleux",
    "bulletPoints": [
      "Nettoyage simple : Nettoyez la base du cordon 1 à 2 fois par jour à l'aide d'une compresse stérile imbibée de sérum physiologique.",
      "Garder au sec (Primordial) : Séchez délicatement en tamponnant avec une compresse sèche. Repliez le bord supérieur de la couche vers l'extérieur pour ne pas frotter le moignon.",
      "Chute naturelle : Le cordon sèche et tombe spontanément entre le 7ème et le 15ème jour. Ne jamais tirer dessus."
    ],
    "expertTip": "Alerte : Consultez si la base du cordon devient très rouge, gonflée ou dégage une odeur anormale."
  },
  {
    "title": "La toilette & le premier bain",
    "subtitle": "Douceur pour la peau fragile du nourrisson",
    "bulletPoints": [
      "Reporter le 1er bain : Il est recommandé d'attendre 48h à 72h après la naissance pour laisser le vernix protecteur pénétrer la peau de bébé.",
      "Température idéale : Eau du bain à 37°C vérifiée au thermomètre, et pièce chauffée à 22-24°C.",
      "Toilette du visage et des yeux : Utilisez une dosette de sérum physiologique différente pour chaque œil, du coin externe vers le coin interne."
    ],
    "expertTip": "Astuce bain apaisé : Enveloppez bébé dans un lange doux en mousseline et plongez-le avec dans l'eau tiède pour le sécuriser."
  },
  {
    "title": "Le change & prévention des érythèmes",
    "subtitle": "Changer bébé en toute sécurité",
    "bulletPoints": [
      "Fréquence : Changez la couche avant ou après chaque repas, soit 6 à 8 fois par jour, et immédiatement après une selle.",
      "Nettoyage doux : Privilégiez de l'eau tiède ou du liniment oléo-calcaire sur un coton bio. Évitez les lingettes parfumées au début.",
      "Séchage des plis : Séchez soigneusement chaque pli de l'aine et des fesses en tamponnant sans frotter pour éviter les macérations."
    ],
    "expertTip": "Sécurité absolue : Gardez toujours une main posée sur bébé lorsqu'il est sur la table à langer, ne vous retournez jamais."
  },
  {
    "title": "Sommeil sécurisé & prévention de la MSN",
    "subtitle": "Les règles d'or pour des nuits sereines",
    "bulletPoints": [
      "Couchage sur le dos : Couchez toujours bébé strictement sur le dos, sur un matelas ferme et plat adapté aux dimensions du lit.",
      "Lit vide de tout objet : Jamais d'oreiller, de couette, de couverture, de tour de lit épais ou de peluches volumineuses dans le lit.",
      "Gigoteuse / Turbulette : Utilisez une gigoteuse adaptée à sa taille (TOG 1 à 2) et maintenez la chambre entre 18°C et 20°C.",
      "Chambre partagée (Cododo) : Faire dormir bébé dans la chambre des parents dans son propre berceau pendant les 6 premiers mois réduit de 50% les risques."
    ],
    "expertTip": "Rappel vital : Ne vous endormez jamais avec bébé sur un canapé ou un fauteuil."
  },
  {
    "title": "Quand consulter le pédiatre en urgence ?",
    "subtitle": "Les signes qui doivent vous alerter",
    "bulletPoints": [
      "Fièvre : Toute température rectale égale ou supérieure à 38°C chez un bébé de moins de 3 mois nécessite une consultation médicale immédiate (ou urgences pédiatriques).",
      "Difficultés respiratoires : Respiration très rapide, battement des narines, ou creux sous les côtes à chaque inspiration (tirage).",
      "Comportement anormal : Bébé très mou, apathique, difficile à réveiller, ou au contraire pleurs inconsolables stridents.",
      "Déshydratation : Absence de couche mouillée pendant plus de 8 heures, lèvres sèches, fontanelle creusée."
    ],
    "expertTip": "Faites confiance à votre instinct parental : Si vous trouvez que votre bébé n'est 'pas comme d'habitude', n'hésitez jamais à appeler le 15 ou les urgences pédiatriques."
  }
];

export function NewbornPage() {
  useLang();
  const [expanded, setExpanded] = useState<number | null>(0);
  const { momName, dadName } = usePregnancy();
  const display = (text: string) => tr(text).replaceAll("Fatou", momName).replaceAll("Bala", dadName);
  return <div className="space-y-4 pb-6"><PageHeader title={tr("Guide Premier Bébé • Maman")} subtitle={tr("Étape par étape : de la naissance aux premières semaines")} icon={<Baby />} />
    {steps.map((step, index) => <section key={step.title} className="card-soft overflow-hidden">
      <h2><button className="flex min-h-11 w-full items-center gap-3 p-5 text-left focus-visible:outline-primary" aria-expanded={expanded === index} aria-controls={`guide-panel-${index}`} id={`guide-title-${index}`} onClick={() => setExpanded(expanded === index ? null : index)}><span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-base text-primary">{localize(index + 1)}</span><span className="flex-1"><span className="block text-base">{localize(step.title)}</span><span className="mt-1 block font-sans text-xs font-normal text-muted-foreground">{localize(step.subtitle)}</span></span><ChevronDown className={`size-5 shrink-0 text-primary transition-transform ${expanded === index ? "rotate-180" : ""}`} /></button></h2>
      <div id={`guide-panel-${index}`} role="region" aria-labelledby={`guide-title-${index}`} hidden={expanded !== index} className="space-y-4 px-5 pb-5"><ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed">{step.bulletPoints.map(point => <li key={point}>{localize(display(point))}</li>)}</ul><p className={`rounded-xl p-4 text-sm leading-relaxed ${index === 7 || index === 3 ? "bg-alert-container text-alert" : "bg-muted text-primary"}`}>{localize(display(step.expertTip))}</p></div>
    </section>)}
  </div>;
}
