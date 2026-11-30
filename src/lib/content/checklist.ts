// Ported from ChecklistData.kt (original Android app).
export interface DefaultChecklistItem { id: number; category: string; title: string }
export interface PrenatalAgendaItem { id: number; title: string; weekRange: string; targetWeek: number; description: string; isCrucial: boolean }
export const HOSPITAL_RECORDS_TITLE = {
  fr: "Dossier médical complet RMA/OB, carte 32BJ Anthem Health Fund, pièce d'identité avec photo & souhaits de naissance — hôpital : NYC Health + Hospitals/Elmhurst (Queens)",
  en: "Complete RMA/OB medical records, 32BJ Anthem Health Fund ID card, photo ID & birth preferences — hospital: NYC Health + Hospitals/Elmhurst (Queens)",
};
const LEGACY_HOSPITAL_RECORDS_FR = "Dossier médical complet RMA/OB, carte 32BJ Anthem Health Fund, pièce d'identité avec photo & souhaits de naissance";
export function hospitalRecordsTitle(title: string, lang: "fr" | "en"): string {
  return title === HOSPITAL_RECORDS_TITLE.fr || title === LEGACY_HOSPITAL_RECORDS_FR ? HOSPITAL_RECORDS_TITLE[lang] : title;
}
export const DEFAULT_CHECKLIST: DefaultChecklistItem[] = [
        // Valise Maternité - Maman (Fatou)
        {id: 1, category: "Valise Maternité (Maman)", title: HOSPITAL_RECORDS_TITLE.fr},
        {id: 2, category: "Valise Maternité (Maman)", title: "Chemises de nuit ouvertes pour allaitement ou pyjamas amples"},
        {id: 3, category: "Valise Maternité (Maman)", title: "Chaussons confortables antidérapants et chaussettes chaudes"},
        {id: 4, category: "Valise Maternité (Maman)", title: "Culottes jetables en filet ou coton et serviettes hygiéniques post-partum"},
        {id: 5, category: "Valise Maternité (Maman)", title: "Soutiens-gorge d'allaitement et coussinets absorbants"},
        {id: 6, category: "Valise Maternité (Maman)", title: "Crème apaisante à la lanoline pour mamelons et brumisateur d'eau"},
        {id: 7, category: "Valise Maternité (Maman)", title: "Trousse de toilette personnelle, élastiques, baume à lèvres"},
        {id: 8, category: "Valise Maternité (Maman)", title: "Coussin d'allaitement et chargeur de téléphone extra-long"},

        // Valise Maternité - Bébé (Jour J & Séjour)
        {id: 9, category: "Valise Maternité (Bébé - Jour J)", title: "Tenue de naissance salle d'accouchement (body croisé, pyjama chaud velours, bonnet, chaussons)"},
        {id: 10, category: "Valise Maternité (Bébé - Jour J)", title: "6 bodies en coton (ouverture croisée / cache-cœur, taille 1 mois)"},
        {id: 11, category: "Valise Maternité (Bébé - Jour J)", title: "6 pyjamas doux et confortables en velours"},
        {id: 12, category: "Valise Maternité (Bébé - Jour J)", title: "2 brassières ou gilets en laine / tricot chaud"},
        {id: 13, category: "Valise Maternité (Bébé - Jour J)", title: "2 bonnets en coton et 3 paires de chaussettes"},
        {id: 14, category: "Valise Maternité (Bébé - Jour J)", title: "4 langes doux en mousseline de coton et 3 bavoirs naissance"},
        {id: 15, category: "Valise Maternité (Bébé - Jour J)", title: "2 capes de bain éponge et gigoteuse / turbulette (0-6M)"},
        {id: 16, category: "Valise Maternité (Bébé - Jour J)", title: "Siège auto homologué groupe 0+ installé pour la sortie"},

        // Choses à Acheter Avant la Naissance
        {id: 21, category: "À Acheter Avant la Naissance", title: "Lit bébé ou berceau cododo aux normes de sécurité"},
        {id: 22, category: "À Acheter Avant la Naissance", title: "Matelas ferme adapté au lit et alèse imperméable respirante"},
        {id: 23, category: "À Acheter Avant la Naissance", title: "Poussette adaptée dès la naissance avec nacelle / cosy"},
        {id: 24, category: "À Acheter Avant la Naissance", title: "Table ou matelas à langer avec rebords sécurisés"},
        {id: 25, category: "À Acheter Avant la Naissance", title: "Thermomètre médical rectal souple et thermomètre de bain"},
        {id: 26, category: "À Acheter Avant la Naissance", title: "Baignoire pour bébé ergonomique et gel lavant corps & cheveux surgras"},
        {id: 27, category: "À Acheter Avant la Naissance", title: "Paquet de couches taille 1 (2-5 kg) et liniment oléo-calcaire / coton bio"},
        {id: 28, category: "À Acheter Avant la Naissance", title: "Sérum physiologique en unidoses et compresses stériles"},

        // Choses à Acheter Après la Naissance
        {id: 29, category: "À Acheter Après la Naissance", title: "Tire-lait électrique ou manuel (selon choix et confort d'allaitement)"},
        {id: 30, category: "À Acheter Après la Naissance", title: "Biberons anti-coliques supplémentaires et goupillon de nettoyage"},
        {id: 31, category: "À Acheter Après la Naissance", title: "Vêtements taille 3 mois selon le rythme de croissance réel de bébé"},
        {id: 32, category: "À Acheter Après la Naissance", title: "Écharpe de portage ou porte-bébé physiologique testé avec bébé"},
        {id: 33, category: "À Acheter Après la Naissance", title: "Tapis d'éveil d'activité pour les temps sur le ventre (tummy time)"},
        {id: 34, category: "À Acheter Après la Naissance", title: "Veilleuse douce et babyphone caméra"}
    ]
;
export const PRENATAL_AGENDA: PrenatalAgendaItem[] = [
        {
            id: 1,
            title: "Première visite prénatale & Échographie de datation",
            weekRange: "Semaines 8–10",
            targetWeek: 8,
            description: "Confirmer l'âge gestationnel, écouter le cœur et réaliser le bilan sanguin initial.",
            isCrucial: true
        },
        {
            id: 2,
            title: "Dépistage du 1er trimestre (T1 / DPNI)",
            weekRange: "Semaines 11–13",
            targetWeek: 12,
            description: "Mesure de la clarté nucale et prise de sang des marqueurs sériques ou ADN fœtal libre.",
            isCrucial: false
        },
        {
            id: 3,
            title: "Échographie morphologique détaillée (T2)",
            weekRange: "Semaines 18–22",
            targetWeek: 20,
            description: "Examen complet de la croissance et des organes de bébé : cerveau, cœur, colonne vertébrale, reins et placenta.",
            isCrucial: true
        },
        {
            id: 4,
            title: "Dépistage du diabète gestationnel (HGPO)",
            weekRange: "Semaines 24–28",
            targetWeek: 26,
            description: "Test de glycémie provoquée par voie orale et contrôle du taux de fer pour prévenir l'anémie.",
            isCrucial: true
        },
        {
            id: 5,
            title: "Rappel Coqueluche (Tdap) & Prévention Rhésus",
            weekRange: "Semaines 27–36",
            targetWeek: 28,
            description: "Vaccination maternelle contre la coqueluche pour protéger le nouveau-né ; injection Rhophylac si Rhésus négatif.",
            isCrucial: true
        },
        {
            id: 6,
            title: "Dépistage Streptocoque B (SGB)",
            weekRange: "Semaines 35–37",
            targetWeek: 36,
            description: "Prélèvement vaginal rapide de routine pour anticiper si une antibioprophylaxie est utile le jour J.",
            isCrucial: true
        },
        {
            id: 7,
            title: "Consultations hebdomadaires de fin de grossesse",
            weekRange: "Semaines 36–40",
            targetWeek: 38,
            description: "Suivi du col, de la tension artérielle, de la position de bébé et des mouvements fœtaux jusqu'à l'accouchement.",
            isCrucial: true
        }
    ]
;
