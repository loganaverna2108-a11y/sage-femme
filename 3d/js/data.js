// Textes historiques : repris tels quels du jeu original.
// Pour corriger un fait, une question ou une réponse, c'est ici et nulle part ailleurs.

const HOME = 'À domicile';
const HOSPITAL = 'Maternité hospitalière';

export const NOW = {
  Formation: '240 ECTS, au moins 4 600 h',
  Autonomie: 'Grossesse et accouchement physiologiques',
  Matériel: 'Échographe, monitoring',
  Lieu: 'Hôpital et extrahospitalier',
  Médecins: 'Collaboration en cas de risque',
};

function epoch(years, name, story, fact, tool, quiz, compare, look) {
  const [Formation, Autonomie, Lieu, Médecins] = compare;
  return { years, name, story, fact, tool, quiz: { question: quiz[0], good: quiz[1], bad: quiz[2] }, compare: { Formation, Autonomie, Matériel: tool, Lieu, Médecins }, ...look };
}

// look.others = matériel d'autres époques proposé comme intrus (numéros d'époque, 0 à 7)
export const EPOCHS = [
  epoch('1830–1900', 'Thérèse', 'Je suis dentellière. Mon premier enfant arrive, ici, à la lueur de la bougie.',
    'La loi du 12 mars 1818 reconnaît les sages-femmes parmi les professions de l’art de guérir. Vers 1885, environ 2 286 sont autorisées à exercer.',
    'Bassine et linge propre', ['Que faire en cas de complication ?', 'Appeler le médecin', 'Opérer moi-même'],
    ['École d’accouchement, 18 mois à 2 ans', 'Accouchements naturels', HOME, 'Appelés en cas de complication'],
    { others: [7, 4] }),
  epoch('1900–1945', 'Victorine', 'À la ferme, toute la famille attend ce bébé avec impatience !',
    'Les naissances ont encore surtout lieu à domicile. L’hygiène, l’asepsie et la surveillance des grossesses progressent.',
    'Linge bouilli et savon', ['Quel progrès marque cette période ?', 'L’hygiène et l’asepsie', 'L’échographie'],
    ['Anatomie et physiologie renforcées', 'Place essentielle dans les familles', HOME, 'Place croissante'],
    { others: [6, 7] }),
  epoch('1945–1957', 'Christiane', 'Ma mère a accouché chez elle. Moi, je découvre la maternité.',
    'En 1945, l’assurance maladie-invalidité obligatoire prévoit une intervention pour les accouchements hospitaliers. Les maternités se développent.',
    'Stéthoscope obstétrical', ['Qu’est-ce qui favorise l’hôpital ?', 'L’assurance maladie de 1945', 'La loi de 2015'],
    ['Intégration aux équipes', 'Réduite par le cadre hospitalier', HOSPITAL, 'Gynécologues plus présents'],
    { others: [5, 7] }),
  epoch('1957–1967', 'Maria', 'On vous appelle « infirmière accoucheuse » maintenant ?',
    'En 1957, en Belgique francophone, la formation est intégrée à celle des infirmières. L’arrêté royal n° 78 date du 10 novembre 1967.',
    'Tensiomètre et stéthoscope', ['Quelle formation suit-on alors ?', 'Infirmière, puis obstétrique', 'Un master en échographie'],
    ['Infirmière puis obstétrique', 'Intégrée aux soins infirmiers', HOSPITAL, 'Travail en équipe hospitalière'],
    { others: [6, 7] }),
  epoch('1967–1991', 'Christine', 'Je voudrais comprendre et participer aux décisions.',
    '1980 : directives européennes sur la formation. 1988 : création du CCAB. L’arrêté royal du 1er février 1991 élargit les compétences.',
    'Monitoring de l’époque', ['Que fait l’arrêté royal de 1991 ?', 'Il élargit les compétences', 'Il supprime la profession'],
    ['Harmonisation européenne', 'Reconnaissance progressive', HOSPITAL, 'Appel si la situation sort de la norme'],
    { others: [0, 6] }),
  epoch('1991–2007', 'Aurélie', 'Vous êtes donc sage-femme, une profession à part entière !',
    'Le cadre légal évolue en 2006. En 2007, l’appellation officielle « sage-femme » remplace « infirmière accoucheuse ».',
    'Monitoring et doppler', ['Quelle appellation revient en 2007 ?', 'Sage-femme', 'Matrone'],
    ['Spécialité reconnue', 'Identité renforcée', HOSPITAL, 'Partenariat clarifié'],
    { others: [0, 1] }),
  epoch('2008–2015', 'Pauline', 'Vos études ont duré quatre ans ? Je me sens entre de bonnes mains.',
    'Formation de 240 ECTS. En 2014, prescription encadrée de certains médicaments. La loi coordonnée du 10 mai 2015 clarifie les compétences.',
    'Monitoring numérique', ['La prescription dès 2014 est…', 'Possible et encadrée', 'Sans aucune limite'],
    ['240 ECTS en quatre ans', 'Compétences clarifiées', HOSPITAL, 'Collaboration et relais'],
    { others: [0, 2] }),
  epoch('2016–2026', 'Emma', 'J’ai un projet de naissance : de la mobilité, du calme et du peau à peau.',
    'La formation clinique est renforcée en 2016. La sage-femme exerce à l’hôpital et hors hôpital : suivi, naissance, allaitement, parentalité.',
    'Échographe et monitoring', ['Face à un risque, la sage-femme…', 'Collabore avec le médecin', 'Reste seule'],
    ['Formation', 'Autonomie', 'Lieu', 'Médecins'].map(key => NOW[key]),
    { others: [0, 1] }),
];

export const CONTRACTION = { question: 'Une contraction arrive. Que proposer ?', good: 'Observer, rassurer et respirer ensemble', bad: 'La laisser seule' };
export const HELP = { good: 'Demander une aide médicale', bad: 'Attendre sans prévenir' };
// Pendant le travail, puis après la naissance.
export const COMPLICATIONS_BEFORE = ['Le travail ne progresse plus.', 'La position du bébé semble inhabituelle.'];
export const COMPLICATIONS_AFTER = ['Après la naissance, les saignements semblent trop abondants.'];
export const CARE = {
  question: 'Bébé est là ! Quels premiers soins ?',
  good: ['Sécher le bébé', 'Le garder au chaud', 'Surveiller mère et bébé'],
  bad: ['Les laisser sans surveillance', 'Quitter la pièce aussitôt'],
  answer: 'Sécher, garder au chaud et surveiller mère et bébé',
};

export const BADGES = [
  { need: 1, name: 'Première naissance' },
  { need: 2, name: 'Experte du domicile' },
  { need: 4, name: 'Maîtrise de la maternité' },
  { need: 6, name: 'Voyageuse du temps' },
  { need: 8, name: 'Huit époques accomplies' },
];

export const DISCLAIMER = 'Document fictif à vocation ludique et pédagogique. Ce document ne constitue pas un diplôme professionnel et n’a aucune valeur officielle.';
