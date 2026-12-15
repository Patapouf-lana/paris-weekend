export type Kind = 'culture' | 'food' | 'atelier' | 'plein-air' | 'sport' | 'shopping' | 'hotel';
export type Status = 'À faire' | 'Prévu' | 'Réservé' | 'En cours' | 'Terminé' | 'Annulé';
export type Place = {
  id: string;
  name: string;
  short: string;
  kind: Kind;
  address: string;
  area: string;
  coordinates?: [number, number];
  lines: string[];
  description: string;
  duration: string;
  priceEach?: number;
  nonEeaPriceEach?: number;
  youthFreeBefore?: number;
  youthPriceEach?: number;
  youthNonEeaPriceEach?: number;
  youthRequiresEea?: boolean;
  priceLabel: string;
  youthPriceLabel?: string;
  priceState: 'verified' | 'estimate' | 'check' | 'unknown';
  priority: number;
  official?: string;
  source?: string;
  highlight?: string;
  openNote?: string;
  image?: string;
  imageCaption?: string;
  imageCredit?: string;
  imageSource?: string;
  status?: Status;
  scheduled?: boolean;
};

export const checkedAt = '15 décembre 2026';

export const places: Place[] = [
  { id: 'louvre', name: 'Musée du Louvre', short: 'Le Louvre', kind: 'culture', address: 'Rue de Rivoli, 75001 Paris', area: 'Louvre · 1er', coordinates: [48.8606, 2.3376], lines: ['1', '7'], description: 'Gardez une vraie plage de 2 h 30 à 3 h, puis choisissez quelques salles à l’avance. La réservation d’un créneau est vivement conseillée.', duration: '2 h 30 – 3 h', priceEach: 22, nonEeaPriceEach: 32, youthFreeBefore: 26, youthRequiresEea: true, youthPriceLabel: 'Gratuit · moins de 26 ans France/EEE', priceLabel: '22 € France/EEE · 32 € hors EEE', priceState: 'verified', priority: 1, official: 'https://www.louvre.fr/visiter/horaires-tarifs', source: 'https://www.louvre.fr/visiter/horaires-tarifs?tab=musee-du-louvre', highlight: 'Gratuit pour vous à 19 ans si vous présentez chacun une pièce d’identité française.', openNote: 'Fermé le mardi. Les billets gratuits se réservent sur le site officiel ; pièce d’identité à présenter.', image: './images/louvre.jpg', imageCaption: 'Cour Napoléon et pyramide du Louvre', imageCredit: 'Benh LIEU SONG · CC BY-SA 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Louvre_Museum_Wikimedia_Commons.jpg' },
  { id: 'black-angus', name: 'Black Angus République', short: 'Black Angus', kind: 'food', address: '8 place de la République, 75011 Paris', area: 'République · 11e', coordinates: [48.8674, 2.3640], lines: ['3', '5', '8', '9', '11'], description: 'Le Black Red est un cœur de rumsteak Angus, servi avec frites et purée. Ce n’est pas du bœuf de Kobe.', duration: '1 h 30', priceEach: 29, priceLabel: '29 € le Black Red · hors boissons', priceState: 'verified', priority: 2, official: 'https://restaurantblackangus.com/black-angus-republique/', source: 'https://restaurantblackangus.com/black-angus-republique/', highlight: 'Duo estimé à 58 € hors boissons et suppléments.', image: './images/black-angus.jpg', imageCaption: 'Place de la République · secteur du restaurant', imageCredit: 'Gerda Arendt · CC0', imageSource: 'https://commons.wikimedia.org/wiki/File:Place_de_la_R%C3%A9publique,_Paris.jpg' },
  { id: 'gutea', name: 'GuTea · bubble tea & peinture', short: 'GuTea', kind: 'atelier', address: '1 rue des Tanneries, 75013 Paris', area: 'Gobelins · 13e', coordinates: [48.8270, 2.3606], lines: ['6', '7'], description: 'Adresse vérifiée pour le café créatif que vous aviez en tête : on peint un support en buvant un bubble tea. Le prix varie selon l’objet choisi.', duration: '1 h 30 – 2 h', priceLabel: 'Support et boisson : tarif à confirmer', priceState: 'check', priority: 3, official: 'https://gutea.fr/', source: 'https://mesloisirs.fr/xp/cafes-creatifs-ateliers-diy-gutea-13eme-bubble-tea-cafe-peinture', highlight: 'Réservation, horaires et modèles disponibles à confirmer directement.', image: './images/gutea.jpg', imageCaption: 'Rue des Tanneries · quartier de GuTea', imageCredit: 'VVVCFFrance · CC BY-SA 4.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Rue_des_tanneries.jpg' },
  { id: 'evolution', name: 'Grande Galerie de l’Évolution', short: 'Grande Galerie', kind: 'culture', address: '36 rue Geoffroy-Saint-Hilaire, 75005 Paris', area: 'Jardin des Plantes · 5e', coordinates: [48.8437, 2.3567], lines: ['5', '7', '10'], description: 'Une belle visite à combiner avec le Jardin des Plantes et le quartier latin. Vérifiez le billet et les horaires proches du départ.', duration: '1 h 30 – 2 h', priceEach: 13, youthFreeBefore: 25, youthRequiresEea: false, youthPriceLabel: 'Gratuit · moins de 25 ans', priceLabel: '13 € plein tarif · fermée le mardi', priceState: 'verified', priority: 4, official: 'https://www.jardindesplantesdeparis.fr/fr/grande-galerie-de-l-evolution', source: 'https://www.jardindesplantesdeparis.fr/fr/questions-frequentes', highlight: 'Les espaces permanents des Galeries du Muséum sont gratuits avant 25 ans.', openNote: 'Fermée le mardi. Pièce d’identité à présenter ; les expositions temporaires peuvent avoir leurs propres tarifs.', image: './images/evolution.jpg', imageCaption: 'Grande Galerie · vue intérieure', imageCredit: 'sacratomato_hr · CC BY-SA 2.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Interior_of_the_Grande_galerie_de_l%27%C3%A9volution,_Paris_3_June_2010.jpg' },
  { id: 'jardin', name: 'Jardin du Luxembourg', short: 'Luxembourg', kind: 'plein-air', address: 'Rue de Médicis, 75006 Paris', area: 'Saint-Germain · 6e', coordinates: [48.8462, 2.3371], lines: ['4', '10'], description: 'Pause sans billet après le musée. En janvier, prévoyez une promenade courte et vérifiez les horaires saisonniers des grilles.', duration: '45 min – 1 h', priceEach: 0, priceLabel: 'Gratuit', priceState: 'verified', priority: 5, official: 'https://www.senat.fr/visite/jardin/horaires.html', source: 'https://www.senat.fr/visite/jardin/horaires.html', image: './images/luxembourg.jpg', imageCaption: 'Jardin du Luxembourg · terrasse du Fer-à-Cheval', imageCredit: 'besopha · CC BY-SA 2.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Le_jardin_du_Luxembourg_%C3%A0_Paris.jpg' },
  { id: 'rink-bercy', name: 'Patinoire Sonja Henie · Bercy', short: 'Patinoire Bercy', kind: 'sport', address: '8 boulevard de Bercy, 75012 Paris', area: 'Bercy · 12e', coordinates: [48.8382, 2.3788], lines: ['6', '14'], description: 'Piste accessible au public. En haute saison, l’entrée journée adulte affichée est 5,50 € ; location des patins 3,80 €. Séances exactes de janvier à confirmer.', duration: '1 h 30 – 2 h', priceEach: 9.3, priceLabel: '5,50 € + 3,80 € de patins / personne', priceState: 'verified', priority: 6, official: 'https://www.accorarena.com/fr/le-faubourg/patinoire/tarifs', source: 'https://www.accorarena.com/fr/le-faubourg/patinoire/tarifs', highlight: 'Gants et chaussettes chaudes à prévoir ; confirmer les règles de la séance.', openNote: 'Budget connu avec location : 18,60 € pour deux en séance journée haute saison. Horaires de janvier à vérifier.', image: './images/patinoire-bercy.jpg', imageCaption: 'Patinoire de Bercy · match de hockey sur glace', imageCredit: 'Chabe01 · CC BY-SA 4.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Match_Hockey_Glace_Fran%C3%A7ais_Volants_Paris_x_Albatros_Brest_Patinoire_Palais_Omnisports_Paris_Bercy_-_Paris_XII_(FR75)_-_2026-11-07_-_1.jpg' },
  { id: 'rink-pailleron', name: 'Patinoire Pailleron', short: 'Pailleron', kind: 'sport', address: '32 rue Édouard-Pailleron, 75019 Paris', area: 'Buttes-Chaumont · 19e', coordinates: [48.8780, 2.3820], lines: ['5', '7bis'], description: 'Patinoire ludique de 800 m², ouverte en grande partie au grand public. L’entrée adulte haute saison affichée est de 4,50 € ; le prix de location des patins et la séance exacte de janvier restent à confirmer.', duration: '1 h 30 – 2 h', priceEach: 4.5, priceLabel: '4,50 € entrée · location à confirmer', priceState: 'verified', priority: 17, official: 'https://www.paris.fr/lieux/patinoire-pailleron-17935', source: 'https://www.paris.fr/lieux/patinoire-pailleron-17935', highlight: 'L’entrée la moins chère parmi les tarifs affichés, avant location éventuelle.', openNote: 'Les horaires affichés actuellement couvrent jusqu’au 20 décembre 2026 ; vérifier le calendrier de janvier.', image: './images/patinoire-pailleron.jpg', imageCaption: 'Espace Pailleron · façade du complexe (patinoire à l’intérieur)', imageCredit: 'Ralf.treinen · CC BY-SA 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Paris_piscine_pailleron.jpg' },
  { id: 'rink-grand-palais', name: 'Grand Palais de Glace', short: 'Grand Palais', kind: 'sport', address: '7 avenue Winston Churchill, 75008 Paris', area: 'Champs-Élysées · 8e', coordinates: [48.8664, 2.3126], lines: ['1', '13'], description: 'La session 2026, avec location des patins incluse et gants obligatoires, se termine le 6 janvier 2027. Elle ne couvre donc pas les dates du 7 au 10 janvier.', duration: 'Session 3 h', priceEach: 32, priceLabel: '32 € session après-midi · hors dates', priceState: 'verified', priority: 18, official: 'https://www.grandpalais.fr/fr/programme/le-grand-palais-de-glace-2026', source: 'https://www.grandpalais.fr/fr/programme/le-grand-palais-de-glace-2026', highlight: 'Non disponible sur les dates envisagées : fin le 6 janvier 2027.', openNote: 'Tarif après-midi adulte 32 €, location de patins incluse ; gants obligatoires pour la session publiée.', image: './images/grand-palais-glace.jpg', imageCaption: 'Patinoire événementielle au Grand Palais', imageCredit: 'Philippe Burjot · CC BY-SA 4.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Ice_Skating_Event_at_Grand_Palais_%E2%80%93_December_2024.jpg' },
  { id: 'rivoli59', name: '59 Rivoli', short: '59 Rivoli', kind: 'culture', address: '59 rue de Rivoli, 75001 Paris', area: 'Louvre · 1er', coordinates: [48.8605, 2.3475], lines: ['1', '4', '7', '11', '14'], description: 'Ateliers d’artistes ouverts au public, accès libre et gratuit. Une visite légère à associer au Louvre.', duration: '45 min – 1 h', priceEach: 0, priceLabel: 'Entrée libre · gratuite', priceState: 'verified', priority: 7, official: 'https://59rivoli.org/', source: 'https://59rivoli.org/', openNote: 'Mardi–dimanche, 13 h–20 h selon le site officiel.', image: './images/59-rivoli.jpg', imageCaption: 'Façade du 59 Rivoli', imageCredit: 'JJ Georges · CC BY-SA 4.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Fa%C3%A7ade_59_rue_de_Rivoli.jpg' },
  { id: 'orsay', name: 'Musée d’Orsay', short: 'Orsay', kind: 'culture', address: 'Esplanade Valéry Giscard d’Estaing, 75007 Paris', area: 'Saint-Germain · 7e', coordinates: [48.8600, 2.3266], lines: ['12'], description: 'Collections permanentes et expositions. Le jeudi, la nocturne peut aider à alléger le programme.', duration: '2 h', priceEach: 16, youthFreeBefore: 26, youthRequiresEea: true, youthPriceLabel: 'Gratuit · moins de 26 ans France/EEE', priceLabel: '16 € en ligne / adulte', priceState: 'verified', priority: 8, official: 'https://www.musee-orsay.fr/fr/visite/tarifs', source: 'https://www.musee-orsay.fr/fr/visite/tarifs/gratuite', highlight: 'Gratuit pour vous à 19 ans avec pièce d’identité française.', openNote: 'Fermé le lundi. Pièce d’identité à présenter ; travaux d’accueil jusqu’à l’été 2028.', image: './images/orsay.jpg', imageCaption: 'Horloge intérieure du musée d’Orsay', imageCredit: 'David Dennis · CC BY-SA 2.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Mus%C3%A9e_d%27Orsay_clock.jpg' },
  { id: 'petit-palais', name: 'Petit Palais', short: 'Petit Palais', kind: 'culture', address: 'Avenue Winston Churchill, 75008 Paris', area: 'Champs-Élysées · 8e', coordinates: [48.8661, 2.3130], lines: ['1', '13'], description: 'Les collections permanentes des musées de la Ville de Paris sont gratuites ; les expositions temporaires peuvent être payantes.', duration: '1 h 30', priceEach: 0, priceLabel: 'Collections permanentes gratuites', priceState: 'verified', priority: 9, official: 'https://www.petitpalais.paris.fr/', source: 'https://parismusees.paris.fr/fr/votre-visite/tarifs', openNote: 'En général du mardi au dimanche, 10 h–18 h ; à revérifier pour la date choisie.', image: './images/petit-palais.jpg', imageCaption: 'Façade du Petit Palais', imageCredit: 'Roy Kenyon · CC BY-SA 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Petit_Palais.jpg' },
  { id: 'opera', name: 'Palais Garnier', short: 'Opéra Garnier', kind: 'culture', address: 'Place de l’Opéra, 75009 Paris', area: 'Opéra · 9e', coordinates: [48.8719, 2.3316], lines: ['3', '7', '8'], description: 'Visite autonome quand l’activité du théâtre le permet. Réserver en ligne est conseillé ; l’accès peut être limité par les répétitions.', duration: '1 h – 1 h 30', priceEach: 15, nonEeaPriceEach: 25, youthFreeBefore: 26, youthRequiresEea: true, youthPriceEach: 10, youthNonEeaPriceEach: 20, youthPriceLabel: '10 € / personne · tarif jeune France/EEE', priceLabel: '15 € France/EEE · 25 € hors EEE', priceState: 'verified', priority: 10, official: 'https://www.operadeparis.fr/visites/palais-garnier', source: 'https://www.operadeparis.fr/visites/venir-et-visiter/detail-des-tarifs-et-des-justificatifs-associes', openNote: 'Tarif jeune 13–25 ans : 10 € pour les résidents/ressortissants EEE, sur pièce d’identité ou justificatif. Accès soumis à l’activité du théâtre.', image: './images/opera-garnier.jpg', imageCaption: 'Intérieur du Palais Garnier', imageCredit: 'Amethyste du 75 · CC0', imageSource: 'https://commons.wikimedia.org/wiki/File:Garnier_vue_interieure.jpg' },
  { id: 'versailles', name: 'Château de Versailles', short: 'Versailles', kind: 'culture', address: 'Place d’Armes, 78000 Versailles', area: 'Excursion · Yvelines', coordinates: [48.8049, 2.1204], lines: ['RER C'], description: 'Comptez une journée entière avec le trajet. Les collections permanentes et les expositions sont gratuites pour les moins de 26 ans EEE, sur justificatif.', duration: 'Journée', priceEach: 22, nonEeaPriceEach: 27, youthFreeBefore: 26, youthRequiresEea: true, youthPriceLabel: 'Gratuit · moins de 26 ans EEE', priceLabel: '22 € EEE · 27 € hors EEE (hiver)', priceState: 'verified', priority: 11, official: 'https://www.chateauversailles.fr/tarification', source: 'https://www.chateauversailles.fr/preparer-ma-visite/conditions-gratuite', highlight: 'Gratuit pour vous à 19 ans avec pièce d’identité ; créneau gratuit à réserver.', openNote: 'Fermé le lundi. Certaines animations de jardins peuvent demander un billet payant.', image: './images/versailles.jpg', imageCaption: 'Galerie des Glaces · Château de Versailles', imageCredit: 'Dan Dickinson · CC BY 2.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Hall_of_mirrors_at_Chateau_de_Versailles.jpg' },
  { id: 'albert-kahn', name: 'Musée départemental Albert-Kahn', short: 'Albert-Kahn', kind: 'culture', address: '2 rue du Port, 92100 Boulogne-Billancourt', area: 'Boulogne · 92', coordinates: [48.8409, 2.2294], lines: ['10'], description: 'Une visite-jardin à l’ouest de Paris. À traiter comme une demi-journée séparée de Versailles.', duration: '2 h – 3 h', priceLabel: 'Tarif à confirmer', priceState: 'check', priority: 12, official: 'https://albert-kahn.hauts-de-seine.fr/', source: 'https://albert-kahn.hauts-de-seine.fr/', image: './images/albert-kahn.jpg', imageCaption: 'Verger-roseraie du jardin Albert-Kahn', imageCredit: 'Liné1 · CC BY-SA 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Jardin_du_Mus%C3%A9e_Albert-Kahn.Le_verger-roseraie_01_by_Line1.JPG' },
  { id: 'carette', name: 'Carette · pause gourmande', short: 'Carette', kind: 'food', address: 'Place des Vosges, 75003 Paris', area: 'Marais · 3e', coordinates: [48.8555, 2.3652], lines: ['1', '5', '8'], description: 'Une adresse chic pour une boisson chaude et une pâtisserie. La carte et les prix changent : consulter la maison avant de budgéter.', duration: '45 min', priceLabel: 'Carte à consulter', priceState: 'check', priority: 13, official: 'https://www.carette-paris.fr/', source: 'https://www.carette-paris.fr/', image: './images/place-des-vosges.jpg', imageCaption: 'Place des Vosges · quartier du salon Carette', imageCredit: 'André ALLIOT · CC0', imageSource: 'https://commons.wikimedia.org/wiki/File:Place_des_Vosges_%C3%A0_Paris.jpg' },
  { id: 'wingstop', name: 'Wingstop · à choisir selon le quartier', short: 'Wingstop', kind: 'food', address: 'Adresse à sélectionner selon l’itinéraire', area: 'Paris', lines: [], description: 'Conserver comme option de repas. Choisir la branche ouverte la plus proche le moment venu ; menu et prix à vérifier sur la source officielle.', duration: '1 h', priceLabel: 'Menu et adresse à confirmer', priceState: 'check', priority: 14, official: 'https://www.wingstop.fr/', source: 'https://www.wingstop.fr/' },
  { id: 'quad', name: 'Sortie quad près de Paris', short: 'Quad', kind: 'sport', address: 'Prestataire et adresse à confirmer', area: 'Hors Paris', lines: [], description: 'La piste « Ride Quad Paris » reste à vérifier. Permis, âge, caution, assurance, trajet et disponibilités doivent être confirmés directement avant toute réservation.', duration: 'À confirmer', priceLabel: 'Aucun tarif fiable confirmé', priceState: 'unknown', priority: 15, source: 'https://www.google.com/search?q=Ride+Quad+Paris+site+officiel' },
  { id: 'perfume', name: 'Rayan l’homme parfum', short: 'Parfum', kind: 'shopping', address: 'Adresse à retrouver', area: 'Non localisé', lines: [], description: 'Nom conservé dans le carnet. Je n’affiche pas d’adresse tant que le lieu exact n’est pas identifié.', duration: 'À confirmer', priceLabel: 'À renseigner', priceState: 'unknown', priority: 16, source: 'https://www.google.com/search?q=%22Rayan+l%27homme+parfum%22' },
];

export const lineColors: Record<string, string> = {
  '1': '#ffcd00', '2': '#003ca6', '3': '#837902', '4': '#cf009e', '5': '#ff7e2e', '6': '#6eca97',
  '7': '#fa9aba', '8': '#ceadd2', '9': '#b6bd00', '10': '#c9910d', '11': '#704b1c', '12': '#007852',
  '13': '#6ec4e8', '14': '#62259d', '7bis': '#83c491', 'RER C': '#f5a623'
};

export type PlanItem = { id: string; day: number; time: string; status: Status; note?: string; custom?: boolean };

export function starterPlan(days: number, saved: PlanItem[] = [], startDate = '2027-01-07'): PlanItem[] {
  const savedById = new Map(saved.map((item) => [item.id, item]));
  const closedWeekdays: Record<string, number[]> = { louvre: [2], evolution: [2], orsay: [1], rivoli59: [1], 'petit-palais': [1], versailles: [1] };
  const recipe: Array<[number, string, string]> = days === 3 ? [
    [0, '19:30', 'black-angus'],
    [1, '10:00', 'louvre'], [1, '14:00', 'rivoli59'], [1, '16:30', 'gutea'],
    [2, '10:00', 'orsay'], [2, '13:00', 'petit-palais'], [2, '15:30', 'opera']
  ] : [
    [0, '10:00', 'louvre'], [0, '14:15', 'rivoli59'], [0, '19:30', 'black-angus'],
    [1, '10:00', 'gutea'], [1, '13:00', 'evolution'], [1, '16:00', 'jardin'], [1, '18:30', 'rink-bercy'],
    [2, '10:00', 'orsay'], [2, '13:00', 'petit-palais'], [2, '16:00', 'opera'],
    [3, '09:00', 'versailles']
  ];
  const plan: PlanItem[] = recipe.filter(([day]) => day < days).map(([day, time, id]) => {
    const previous = savedById.get(id);
    // Keep confirmed bookings exactly where the couple placed them.
    const startsFriday = new Date(`${startDate}T12:00:00`).getDay() === 5;
    const arrivalNote = id === 'black-angus' && day === 0 && days === 3 && startsFriday ? 'Vendredi : gardez cette étape souple selon l’heure d’arrivée de Lana.' : undefined;
    return previous?.status === 'Réservé' ? { ...previous, note: arrivalNote } : { id, day, time, status: previous?.status ?? 'Prévu', note: arrivalNote };
  });
  for (const item of plan) {
    const closed = closedWeekdays[item.id];
    if (!closed) continue;
    const weekday = (offset: number) => {
      const date = new Date(`${startDate}T12:00:00Z`);
      date.setUTCDate(date.getUTCDate() + offset);
      return date.getUTCDay();
    };
    if (!closed.includes(weekday(item.day))) continue;
    if (item.status === 'Réservé') {
      item.note = `Réservation conservée ; vérifiez la fermeture le ${item.id === 'louvre' || item.id === 'evolution' ? 'mardi' : 'lundi'} avant de déplacer.`;
      continue;
    }
    const nextOpen = Array.from({ length: days }, (_, i) => i).find((candidate) => candidate !== item.day && !closed.includes(weekday(candidate)));
    if (nextOpen !== undefined) item.day = nextOpen;
    else item.note = `Fermé ce jour-là (${item.id === 'louvre' || item.id === 'evolution' ? 'mardi' : 'lundi'}) · choisissez une autre date.`;
  }
  const included = new Set(plan.map((item) => item.id));
  const protectedItems = saved.filter((item) => item.status === 'Réservé' || item.custom).filter((item) => !included.has(item.id));
  return [...plan, ...protectedItems];
}

export type Expense = { id: string; title: string; category: string; amount: number; paidBy: 'Rayan' | 'Lana' | 'À partager'; date: string };

export type StoredState = {
  startDate: string;
  days: number;
  rayanAge: number;
  lanaAge: number;
  eeaEligible: boolean;
  plan: PlanItem[];
  expenses: Expense[];
  budgetLimit: number;
  hotelNightPrice: number | null;
  selectedHotel: string;
  checkedTasks: string[];
  extraPlaces: Place[];
  dark: boolean;
};

export const defaultState: StoredState = {
  startDate: '2027-01-08', days: 3, rayanAge: 19, lanaAge: 19, eeaEligible: true, plan: starterPlan(3, [], '2027-01-08'), expenses: [], budgetLimit: 0,
  hotelNightPrice: 60, selectedHotel: 'meininger', checkedTasks: [], extraPlaces: [], dark: false
};

export const packingTasks = [
  'Manteaux chauds', 'Pulls & vêtements en couches', 'Chaussures confortables', 'Écharpes et gants',
  'Chargeurs & batterie externe', 'Billets et réservations', 'Pièces d’identité', 'Chaussettes pour la patinoire',
  'Vêtements de rechange', 'Télécharger les billets hors ligne'
];

export const hotelOptions = [
  {
    id: 'meininger', name: 'MEININGER Paris Porte de Vincennes', address: '37 boulevard Carnot, 75012 Paris',
    detail: 'Chambre double privée avec salle de bain ; métro 1 à environ 7 min à pied.',
    rate: 'Dès 63 € affichés sur la fiche officielle · tarif de départ, pas le prix de vos dates.',
    extra: 'Taxe de séjour affichée : 3,25 € / personne / nuit. Petit-déjeuner : 12,50 € pré-réservé ou 12,90 € sur place.',
    walk: '7 min du métro Porte de Vincennes', score: '4,2/5 · 2 735 avis (fiche hôtel)',
    image: './images/hotel-vincennes.jpg', imageCaption: 'Porte de Vincennes · photo du quartier, pas de l’hôtel', imageCredit: 'Mbzt · CC BY 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:P1050323_Paris_XII_porte_de_Vincennes_rwk.JPG', url: 'https://www.meininger-hotels.com/fr/hotels/paris/hotel-paris-porte-de-vincennes/', coordinates: [48.8417, 2.4099] as [number, number]
  },
  {
    id: 'ibis-montmartre', name: 'ibis budget Paris Porte de Montmartre', address: '45 rue du Docteur Babinski, 75018 Paris',
    detail: 'Chambre double avec grand lit listée ; salle de bain en chambre et conditions du tarif à confirmer.',
    rate: 'Prix de vos dates à vérifier sur le site officiel.',
    extra: 'Petit-déjeuner en supplément ; parking couvert payant. Métro indiqué à environ 5 min à pied.',
    walk: 'Environ 5 min du métro', score: 'Comparatif d’avis récents à faire avant réservation',
    image: './images/hotel-montmartre.jpg', imageCaption: 'Porte de Montmartre · photo du quartier, pas de l’hôtel', imageCredit: 'KoS · CC BY-SA 3.0', imageSource: 'https://commons.wikimedia.org/wiki/File:Puces_de_saint_ouen.jpg', url: 'https://all.accor.com/hotel/2597/index.fr.shtml', coordinates: [48.9010, 2.3341] as [number, number]
  }
];
