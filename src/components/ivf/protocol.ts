export const PHASES = [
  {
    "title": "Préparation Endométriale (Estrace)",
    "subtitle": "Préparation de la muqueuse utérine avant transfert TEC",
    "durationLabel": "06 nov. – 12 nov.",
    "description": "Préparation progressive de l'endomètre par œstradiol oral afin d'atteindre l'épaisseur optimale en triple feuillet avant l'introduction de la progestérone.",
    "clinicalTip": "Prenez Estrace 2 mg à heures régulières matin et soir avec un grand verre d'eau et ne sautez aucune prise.",
    "number": 1,
    "medications": [
      "Estrace 2 mg (Matin & Soir)",
      "Acide Folique 400 µg"
    ],
    "tasks": [
      {
        "id": "p1_estrace_start",
        "title": "💊 06 nov. (Estrace Day 1)",
        "detail": "Début de l'Estrace 2 mg par voie orale, 2 fois par jour (Matin & Soir) pour la préparation endométriale."
      },
      {
        "id": "p1_t1",
        "title": "Bilan hormonal (E2 & Progestérone)",
        "detail": "Contrôle sanguin de l'œstradiolémie et vérification du blocage."
      },
      {
        "id": "p1_t2",
        "title": "Échographie endométriale",
        "detail": "Validation de l'épaisseur de l'endomètre avant progestérone."
      }
    ],
    "medication": {
      "medicationName": "Estrace 2 mg (Voie Orale)",
      "dosage": "2 mg • 2 fois par jour (Matin & Soir)",
      "scheduleTime": "08h00 & 20h00",
      "route": "Voie orale",
      "instructionSummary": "Début le 06 nov. (Estrace Day 1) : prendre 1 comprimé de 2 mg matin et soir pour la préparation endométriale.",
      "cautionNote": "Pensez à renouveler votre ordonnance à Stop & Shop Pharmacy avant épuisement de la boîte."
    }
  },
  {
    "title": "Soutien Progestérone IM",
    "subtitle": "Injections intramusculaires du soir à heure fixe",
    "durationLabel": "13 nov. – 17 nov.",
    "description": "Introduction de la progestérone injectable en intramusculaire afin d'ouvrir la fenêtre d'implantation utérine 5 jours avant le transfert du blastocyste.",
    "clinicalTip": "Réchauffez la fiole 5 minutes dans la main avant l'injection IM dans le quadrant supéro-externe de la fesse, puis massez doucement.",
    "number": 2,
    "medications": [
      "Progestérone 1.5 mL (50 mg) IM",
      "Estrace 2 mg (Matin & Soir)",
      "Acide Folique 400 µg"
    ],
    "tasks": [
      {
        "id": "p2_prog_start",
        "title": "💉💊 13 nov. (Aujourd'hui) : Progestérone",
        "detail": "Début des injections intramusculaires de Progestérone 1.5 mL (50 mg) dans la fesse, chaque soir à heure fixe."
      },
      {
        "id": "p2_t2",
        "title": "Contrôle pré-transfert",
        "detail": "Préparation des consignes cliniques pour le transfert d'embryon congelé."
      }
    ],
    "medication": {
      "medicationName": "Progestérone 1.5 mL (50 mg) IM",
      "dosage": "1.5 mL (50 mg) • 1 fois par soir",
      "scheduleTime": "Chaque soir à heure fixe",
      "route": "Injection intramusculaire (fesse)",
      "instructionSummary": "Début des injections intramusculaires de Progestérone 1.5 mL (50 mg) dans la fesse, chaque soir à heure fixe, en complément d'Estrace 2 mg matin & soir.",
      "cautionNote": "Alternez fesse gauche et fesse droite chaque soir et vérifiez votre stock d'aiguilles et de flacons."
    }
  },
  {
    "title": "👶 Phase 3 : Transfert (TEC) & Suivi Précoce",
    "subtitle": "Transfert blastocyste euploïde masculin & suivi J2 post-TEC",
    "durationLabel": "18 nov. – 25 nov.",
    "description": "Transfert d'Embryon Congelé (TEC) réalisé le 18 nov. @ 14h30, suivi des contrôles hormonaux précoces et du maintien rigoureux de la progestérone IM.",
    "clinicalTip": "Poursuivez Estrace 2 mg (matin & soir) et Progestérone 1.5 mL (50 mg) IM chaque soir à heure fixe sans interruption jusqu'au résultat Bêta-hCG.",
    "number": 3,
    "medications": [
      "Progestérone 1.5 mL (50 mg) IM",
      "Estrace 2 mg (Matin & Soir)",
      "Acide Folique 400 µg"
    ],
    "tasks": [
      {
        "id": "p3_tec_completed",
        "title": "🎯 18 nov. : Transfert d'Embryon Congelé (TEC)",
        "detail": "Transfert du blastocyste euploïde masculin (Vessie pleine, sans parfum ; créneau 13h–17h)."
      },
      {
        "id": "p3_j2_blood",
        "title": "🩸 20 nov. (J2 post-TEC)",
        "detail": "Prise de sang de contrôle post-transfert (suivi hormonal précoce)."
      }
    ],
    "medication": {
      "medicationName": "Progestérone 1.5 mL (50 mg) IM + Estrace 2 mg",
      "dosage": "1.5 mL (50 mg) IM le soir + Estrace 2 mg 2x/j",
      "scheduleTime": "08h00 • 20h00 (IM heure fixe)",
      "route": "IM (fesse) & Voie orale",
      "instructionSummary": "Maintien du traitement post-TEC : injections IM de Progestérone 1.5 mL (50 mg) chaque soir à heure fixe et Estrace 2 mg matin & soir.",
      "cautionNote": "Ne modifiez jamais vos doses avant la prise de sang Bêta-hCG ; pensez au renouvellement Stop & Shop Pharmacy."
    }
  },
  {
    "title": "Test Bêta-hCG & Échographie Précoce",
    "subtitle": "Confirmation de grossesse et soutien lutéal continu",
    "durationLabel": "27 nov. – S8",
    "description": "Dosage sanguin quantitatif Bêta-hCG puis première échographie de datation et maintien du traitement hormonal selon les résultats cliniques.",
    "clinicalTip": "En cas de test positif, poursuivez votre protocole hormonal jusqu'à l'arrêt progressif validé par votre centre.",
    "number": 4,
    "medications": [
      "Utrogestan / Progestérone IM (Soutien)",
      "Estrace 2 mg",
      "Acide Folique 400 µg"
    ],
    "tasks": [
      {
        "id": "p4_t1",
        "title": "Prise de sang Bêta-hCG quantitative",
        "detail": "Confirmation du taux hCG et contrôle du taux de progestérone."
      },
      {
        "id": "p4_t2",
        "title": "Contrôle Bêta-hCG 48h",
        "detail": "Vérification du doublement régulier du taux hormonal."
      },
      {
        "id": "p4_t3",
        "title": "Échographie précoce (6–7 SA)",
        "detail": "Visualisation du sac gestationnel et de l'activité cardiaque."
      }
    ],
    "medication": {
      "medicationName": "Utrogestan / Progestérone IM (Soutien Lutéal)",
      "dosage": "Selon protocole post-TEC",
      "scheduleTime": "Matin & Soir",
      "route": "IM / Orale",
      "instructionSummary": "Poursuivre le soutien hormonal sans interruption jusqu'à l'évaluation médicale après les résultats Bêta-hCG.",
      "cautionNote": "Vérifiez votre stock et utilisez le rappel de renouvellement Stop & Shop Pharmacy si besoin."
    }
  }
] as const;
