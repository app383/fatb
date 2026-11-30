// Semaines d'aménorrhée (SA) 1 à 42 : taille, poids, rythme cardiaque et narration en français.
// Valeurs moyennes indicatives (longueur tête-talons à partir de 20 SA).
export interface FetalWeek {
  week: number;
  trimester: 1 | 2 | 3;
  sizeComparison: string;
  lengthCm: number;
  weightG: number;
  heartRateBpm: number;
  audioScriptFr: string;
}

type Raw = [number, string, number, number, number, string];
const RAW: Raw[] = [
  [1, "une idée de graine", 0, 0, 0, "Cette première semaine correspond au début de votre cycle : bébé n'est pas encore conçu. Votre corps prépare en silence un nid accueillant. Prenez soin de vous, buvez de l'eau et pensez à l'acide folique."],
  [2, "un grain de pollen", 0, 0, 0, "L'ovulation approche et l'ovule se prépare. C'est le moment où tout peut commencer. Votre muqueuse utérine s'épaissit pour accueillir une future vie."],
  [3, "une tête d'épingle", 0.01, 0, 0, "La fécondation a eu lieu : une cellule unique porte déjà tout le patrimoine génétique de bébé. Elle se divise rapidement en voyageant vers l'utérus. Dans quelques jours, elle va s'y nicher."],
  [4, "une graine de pavot", 0.1, 0, 0, "L'embryon s'implante dans la paroi de l'utérus. Le placenta commence à se former et l'hormone de grossesse augmente. C'est souvent la semaine du test positif."],
  [5, "une graine de sésame", 0.2, 0, 0, "Le tube neural, futur cerveau et moelle épinière, se met en place. Un petit cœur primitif commence à se dessiner. Vous ressentez peut-être déjà de la fatigue."],
  [6, "une lentille", 0.4, 0, 110, "Le cœur de bébé bat pour la première fois, environ cent dix fois par minute. Les bourgeons des bras et des jambes apparaissent. Les nausées peuvent commencer, reposez-vous autant que possible."],
  [7, "une myrtille", 1, 0.5, 120, "Le visage se dessine : de petites taches marquent les futurs yeux et narines. Le cerveau grandit très vite. Bébé mesure environ un centimètre."],
  [8, "une framboise", 1.6, 1, 140, "Les doigts commencent à se former, encore reliés par une fine membrane. Bébé fait déjà de petits mouvements que vous ne sentez pas encore. Son cœur bat très vite, autour de cent quarante battements par minute."],
  [9, "une cerise", 2.3, 2, 155, "L'embryon devient fœtus : tous ses organes principaux sont en place. Les paupières recouvrent ses yeux. Il bouge davantage dans le liquide amniotique."],
  [10, "une fraise", 3.1, 4, 165, "Le cœur de bébé atteint son rythme le plus rapide, environ cent soixante-cinq battements par minute. Ses ongles commencent à pousser. Ses os se solidifient doucement."],
  [11, "une figue", 4.1, 7, 165, "Bébé peut ouvrir et fermer les poings. Sa tête représente encore la moitié de sa taille. La première échographie approche, un moment magique."],
  [12, "un citron vert", 5.4, 14, 160, "C'est la fin du premier trimestre : le risque de fausse couche diminue nettement. Bébé a des réflexes et peut sucer son pouce. Les nausées s'atténuent souvent."],
  [13, "une gousse de petits pois", 7.4, 23, 158, "Les empreintes digitales se forment au bout de ses doigts. Ses cordes vocales se développent. Vous entrez dans le deuxième trimestre, souvent le plus doux."],
  [14, "un citron", 8.7, 43, 155, "Bébé fait des grimaces : il fronce les sourcils et plisse les yeux. Un fin duvet, le lanugo, recouvre sa peau. Votre énergie revient peu à peu."],
  [15, "une pomme", 10.1, 70, 155, "Bébé perçoit la lumière à travers ses paupières fermées. Ses jambes deviennent plus longues que ses bras. Il bouge beaucoup, même si vous ne le sentez pas toujours."],
  [16, "un avocat", 11.6, 100, 150, "Son système nerveux progresse et ses mouvements se coordonnent. Certaines mamans ressentent les premiers papillons dans le ventre. Votre ventre commence à s'arrondir."],
  [17, "une poire", 13, 140, 150, "Le squelette passe du cartilage à l'os. Bébé commence à stocker des graisses. Il entend déjà les bruits de votre corps, comme votre cœur."],
  [18, "un poivron", 14.2, 190, 150, "Les oreilles sont bien en place et bébé entend votre voix. Parlez-lui, chantez-lui une chanson. Ses mouvements deviennent perceptibles."],
  [19, "une mangue", 15.3, 240, 148, "Une couche protectrice, le vernix, recouvre sa peau. Ses sens se développent rapidement. Les zones du cerveau dédiées au goût, à l'odorat et au toucher se spécialisent."],
  [20, "une banane", 25.6, 300, 148, "Vous êtes à mi-parcours ! Bébé mesure environ vingt-cinq centimètres de la tête aux pieds. L'échographie morphologique permet de vérifier chacun de ses organes."],
  [21, "une carotte", 26.7, 360, 146, "Bébé avale du liquide amniotique et s'entraîne à digérer. Ses mouvements sont plus vigoureux. Vous sentez peut-être de petits coups de pied."],
  [22, "une papaye", 27.8, 430, 145, "Ses traits de visage sont bien formés : lèvres, sourcils, paupières. Il ressent le toucher et explore son environnement. Caressez votre ventre, il le perçoit."],
  [23, "un pamplemousse", 28.9, 500, 145, "Ses poumons se préparent en produisant une substance essentielle à la respiration. Bébé réagit aux bruits forts. Son sommeil s'organise en cycles."],
  [24, "un épi de maïs", 30, 600, 145, "Bébé prend du poids régulièrement. Son visage est presque celui d'un nouveau-né. Le dépistage du diabète de grossesse est souvent proposé autour de cette période."],
  [25, "un chou-fleur", 34.6, 660, 144, "Ses cheveux poussent et prennent leur couleur. Bébé reconnaît votre voix parmi les autres. Il peut avoir le hoquet, que vous sentez comme de petits sursauts."],
  [26, "une laitue", 35.6, 760, 144, "Ses yeux commencent à s'ouvrir. Ses poumons continuent de mûrir. Bébé réagit à la lumière et aux sons de plus en plus."],
  [27, "un chou", 36.6, 875, 143, "C'est la fin du deuxième trimestre. Bébé dort et se réveille à des heures régulières. Son cerveau est très actif, il rêve peut-être déjà."],
  [28, "une aubergine", 37.6, 1000, 142, "Bienvenue au troisième trimestre ! Bébé pèse environ un kilo. Il cligne des yeux et suit les variations de lumière. Pensez à compter ses mouvements chaque jour."],
  [29, "une courge", 38.6, 1150, 142, "Ses muscles et ses poumons se renforcent. Bébé donne des coups plus forts. Votre corps travaille beaucoup, accordez-vous des pauses."],
  [30, "un concombre géant", 39.9, 1320, 140, "Son cerveau se plisse pour gagner en capacité. Bébé régule mieux sa température. Ses mouvements changent car la place commence à manquer."],
  [31, "une noix de coco", 41.1, 1500, 140, "Tous ses sens fonctionnent. Bébé tourne la tête d'un côté à l'autre. Il prend environ deux cents grammes par semaine."],
  [32, "une courge butternut", 42.4, 1700, 140, "Ses ongles atteignent le bout de ses doigts. Bébé s'entraîne à respirer. Il se place souvent la tête en bas pour la naissance."],
  [33, "un ananas", 43.7, 1900, 140, "Ses os durcissent, sauf ceux du crâne qui restent souples pour l'accouchement. Son système immunitaire se renforce grâce à vos anticorps. Préparez doucement la valise de maternité."],
  [34, "un melon", 45, 2150, 140, "Ses poumons sont presque matures. Le vernix s'épaissit pour protéger sa peau. Reposez-vous et écoutez votre corps."],
  [35, "un melon miel", 46.2, 2380, 140, "Bébé a moins de place et ses mouvements sont plus des étirements que des coups. Ses reins et son foie fonctionnent. Il continue de prendre du poids."],
  [36, "une laitue romaine", 47.4, 2600, 140, "Bébé descend peu à peu dans votre bassin. Sa graisse lui donne des joues rebondies. Vous respirez peut-être un peu mieux."],
  [37, "une botte de blettes", 48.6, 2850, 140, "Bébé est considéré à terme précoce. Il s'exerce à téter, cligner et respirer. Gardez le numéro de la maternité à portée de main."],
  [38, "un poireau", 49.8, 3080, 140, "Ses organes sont prêts pour la vie extérieure. Le lanugo disparaît presque entièrement. Chaque jour le rapproche de vos bras."],
  [39, "une petite pastèque", 50.7, 3290, 140, "Bébé est à terme. Son cerveau continue de se développer très vite. Surveillez les contractions régulières et la perte des eaux."],
  [40, "une pastèque", 51.2, 3460, 140, "C'est la date prévue d'accouchement ! Seuls quelques bébés naissent pile ce jour-là. Bébé est prêt à vous rencontrer."],
  [41, "une citrouille", 51.5, 3600, 140, "Bébé prend son temps, c'est fréquent. L'équipe médicale vous surveille de près. Restez attentive à ses mouvements et reposez-vous."],
  [42, "une grosse citrouille", 51.7, 3700, 140, "Au-delà de quarante et une semaines, un déclenchement est généralement proposé. Bébé est bien formé et prêt. Votre rencontre est imminente."],
];

export const FETAL_WEEKS: FetalWeek[] = RAW.map(([week, sizeComparison, lengthCm, weightG, heartRateBpm, audioScriptFr]) => ({
  week,
  trimester: week <= 13 ? 1 : week <= 27 ? 2 : 3,
  sizeComparison,
  lengthCm,
  weightG,
  heartRateBpm,
  audioScriptFr,
}));

export function getFetalWeek(week: number): FetalWeek {
  const w = Math.min(42, Math.max(1, Math.round(week)));
  return FETAL_WEEKS[w - 1]!;
}
