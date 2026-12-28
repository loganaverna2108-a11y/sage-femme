// Mini-jeux : dans un quiz, la première réponse est la bonne (mélangée à l'affichage).
const quiz = (question, answers, why) => ({ type: 'quiz', question, answers, why });
const select = (question, good, bad, why) => ({ type: 'select', question, good, bad, why });
const order = (question, list, why) => ({ type: 'order', question, list, why });
const match = (question, pairs, why) => ({ type: 'match', question, pairs, why });

export const ERAS = [
  {
    years: '1800–1830', title: 'Les premières formations', color: '#e8c9a0', icon: '📖', room: 'room-old', sprite: 'patient-old',
    patient: 'Marie', mood: '😟 Inquiète', reward: '🧺 Panier de linge',
    intro: 'Territoires de la Belgique actuelle : l’État belge n’existe pas encore. Une formation encadrée se développe.',
    games: [
      quiz('« C’est mon premier enfant… Êtes-vous formée ? »', ['Oui, je suis des cours et je reste à votre écoute.', 'Ne posez pas de questions.', 'Je vais consulter mon ordinateur.'], 'Écouter et rassurer compte. Des cours d’accouchement s’organisent alors.'),
      select('Retrouvez les 3 objets adaptés à l’époque.', ['🧺 Linge', '🥣 Bassine', '📖 Cahier'], ['📱 Téléphone', '🖥️ Écran'], 'Linge, bassine et cahier conviennent ; les appareils électroniques sont anachroniques.'),
      quiz('Quelle maternité ouvre en 1805 ?', ['L’hospice de maternité de Liège', 'Une clinique numérique', 'Une maternité de l’État belge'], 'L’hospice de Liège ouvre en 1805, avant l’indépendance de 1830.')
    ],
    sheet: 'La loi française du 10 mars 1803 concerne notamment les diplômes et cours d’accouchement. Dès 1818, le régime des Pays-Bas réglemente les professions de santé.'
  },
  {
    years: '1830–1880', title: 'Le développement des écoles', color: '#f5b5c8', icon: '🏫', room: 'room-old', sprite: 'patient-old',
    patient: 'Jeanne', mood: '😴 Fatiguée', reward: '🎓 Diplôme décoratif',
    intro: 'Après l’indépendance, les formations provinciales se développent.',
    games: [
      quiz('« Mon village est loin de la ville. Qui peut m’aider ? »', ['Une sage-femme proche des familles rurales.', 'Un service de télésuivi.', 'Personne ne peut venir.'], 'L’accès aux soins dans les communes rurales est un enjeu important.'),
      order('Remettez ce parcours simplifié dans l’ordre.', ['Admission', 'Cours et pratique', 'Examen', 'Exercice'], 'La formation associe théorie et pratique, puis évaluation.'),
      quiz('Que se passe-t-il pour les écoles ?', ['De nouvelles écoles sont créées progressivement.', 'Toutes ouvrent le même jour.', 'Les cours disparaissent.'], 'Le développement est progressif et varie selon les lieux.')
    ],
    sheet: 'Les formations provinciales associent théorie, pratique et examens. Les détails locaux doivent être vérifiés dans les archives provinciales.'
  },
  {
    years: '1880–1900', title: 'Une profession mieux encadrée', color: '#cbb8ea', icon: '📜', room: 'room-old', sprite: 'patient-old',
    patient: 'Louise, élève', mood: '😰 Stressée', reward: '📜 Programme ancien',
    intro: 'La formation est réorganisée et ses conditions renforcées.',
    games: [
      quiz('« Il y a tant à apprendre ! »', ['Avançons ensemble, étape par étape.', 'L’étude est inutile.', 'Une IA passera l’examen.'], 'Un enseignement renforcé demande aussi un bon accompagnement.'),
      match('Associez chaque notion à son sens.', [['Admission', 'Entrer à l’école'], ['Théorie', 'Suivre les leçons'], ['Pratique', 'Apprendre sur le terrain']], 'Ces notions structurent la formation.'),
      quiz('Que vise l’arrêté du 30 décembre 1884 ?', ['L’organisation des écoles et le programme', 'Les objets connectés', 'La fin des études'], 'Il concerne l’organisation des écoles et l’enseignement.')
    ],
    sheet: 'L’arrêté royal du 30 décembre 1884 participe à la réorganisation des écoles et du programme.'
  },
  {
    years: '1900–1945', title: 'Au domicile des familles', color: '#f3cf8f', icon: '🏠', room: 'room-old', sprite: 'patient-old',
    patient: 'Élise', mood: '😟 Inquiète', reward: '👜 Sacoche de visite',
    intro: 'Les naissances à domicile restent très importantes pendant une grande partie de cette période.',
    games: [
      quiz('« Et si une difficulté apparaît ? »', ['Nous ferons appel à un médecin.', 'Nous cacherons le problème.', 'Nous attendrons sans rien dire.'], 'Un médecin ou chirurgien peut être appelé en cas de difficulté.'),
      select('Repérez les 3 éléments d’hygiène.', ['🧼 Savon', '💧 Eau propre', '🧺 Linge propre'], ['🎩 Chapeau', '🕰️ Horloge'], 'Mains, eau et linge propres contribuent à l’hygiène.'),
      quiz('Où la sage-femme accompagne-t-elle souvent les familles ?', ['À leur domicile', 'Uniquement en visioconférence', 'Dans une station spatiale'], 'L’environnement familial est central à cette époque.')
    ],
    sheet: 'La sage-femme se rend auprès des familles. L’hygiène et la surveillance évoluent ; le médecin peut être appelé.'
  },
  {
    years: '1945–1970', title: 'Vers la maternité hospitalière', color: '#a9d5ee', icon: '🏥', room: 'room-hospital', sprite: 'patient-mid',
    patient: 'Monique', mood: '😯 Intimidée', reward: '🏆 Trophée maternité',
    intro: 'L’accouchement à l’hôpital se développe et les équipes changent.',
    games: [
      quiz('« Tout est grand ici… »', ['Je vous présente l’équipe et reste à l’écoute.', 'Vous n’avez rien à demander.', 'Un robot vous accueillera.'], 'La sage-femme s’intègre progressivement aux équipes hospitalières.'),
      match('Associez les rôles.', [['Sage-femme', 'Accompagner la naissance'], ['Médecin', 'Prendre en charge les complications'], ['Élève', 'Apprendre sous supervision']], 'Chaque personne a un rôle complémentaire.'),
      order('Classez du plus ancien au plus récent.', ['Code de déontologie (1949)', 'Réforme des études (1957)', 'Arrêté royal n° 78 (1967)'], 'Déontologie, formation et exercice évoluent successivement.')
    ],
    sheet: 'Repères : code de déontologie de 1949, réforme de 1957 et arrêté royal n° 78 du 10 novembre 1967.'
  },
  {
    years: '1970–2000', title: 'L’autonomie professionnelle évolue', color: '#b8d8b4', icon: '🤝', room: 'room-hospital', sprite: 'patient-mid',
    patient: 'Nathalie', mood: '😊 Curieuse', reward: '🏅 Médaille d’autonomie',
    intro: 'Les maternités se modernisent et les responsabilités se précisent.',
    games: [
      quiz('« Puis-je participer aux décisions ? »', ['Oui, parlons de vos besoins et des options.', 'Non, gardez le silence.', 'Votre avis est sans importance.'], 'Informer et écouter soutient la participation.'),
      order('Classez ces repères.', ['Directives européennes (1980)', 'Comité de coordination (1988)', 'Arrêté sur les compétences (1991)'], 'Formation, représentation et compétences se structurent.'),
      quiz('Que concerne l’arrêté du 1er février 1991 ?', ['Les compétences professionnelles', 'La création de la Belgique', 'La fin de la profession'], 'Il constitue un repère sur les compétences.')
    ],
    sheet: 'Directives européennes de 1980, Comité de coordination de 1988 et arrêté royal du 1er février 1991 marquent cette évolution.'
  },
  {
    years: '2000–2025', title: 'La sage-femme aujourd’hui', color: '#9fd6c8', icon: '🩺', room: 'room-now', sprite: 'patient-now',
    patient: 'Amina', mood: '😌 Confiante', reward: '👗 Badge contemporain',
    intro: 'Suivi, prévention et collaboration s’inscrivent dans un cadre légal.',
    games: [
      quiz('« Ma grossesse se passe bien. Pouvez-vous me suivre ? »', ['Oui, dans le cadre légal et en collaboration si nécessaire.', 'Oui, sans jamais consulter personne.', 'Non, je ne parle qu’aux médecins.'], 'Le suivi physiologique fait partie de l’activité légale.'),
      match('Associez situation et réponse.', [['Suivi physiologique', 'Sage-femme'], ['Risque repéré', 'Collaboration médicale'], ['Après la naissance', 'Suivi post-partum']], 'Reconnaître un risque permet une collaboration adaptée.'),
      quiz('La loi du 13 décembre 2006 entre en vigueur…', ['Le 1er janvier 2007', 'En 1805', 'En 2050'], 'C’est un repère du cadre professionnel contemporain.')
    ],
    sheet: 'Loi du 13 décembre 2006, en vigueur le 1er janvier 2007 ; arrêté royal du 8 juin 2007 sur notamment le titre et la formation continue.'
  },
  {
    years: '2025–2050', title: 'La sage-femme du futur', color: '#c4b5fd', icon: '✨', room: 'room-now', sprite: 'patient-now',
    patient: 'Lina', mood: '🤔 Pensive', reward: '🌟 Étoile du futur', fiction: true,
    intro: 'Imaginons des outils qui gardent l’humain au centre.',
    games: [
      quiz('« Qui verra mes données ? »', ['Vous décidez, avec des accès clairs et protégés.', 'Tout le monde, sans accord.', 'Je ne vous le dirai pas.'], 'Consentement et confidentialité restent essentiels.'),
      select('Construisez une maternité respectueuse : 3 choix.', ['🔐 Données protégées', '💬 Temps d’écoute', '📱 Télésuivi choisi'], ['👁️ Surveillance cachée', '🤖 IA sans humain'], 'L’innovation doit servir les patientes.'),
      quiz('Quel rôle donner à l’IA imaginée ?', ['Une aide que l’humain peut contester', 'Une décision obligatoire', 'Remplacer toute écoute'], 'Dans ce scénario, l’IA reste une aide.')
    ],
    sheet: 'Télésuivi, IA et équipements connectés sont ici imaginés : ce ne sont pas des faits historiques.'
  }
];

export const SOURCES = 'Loi du 10 mars 1803 (19 ventôse an XI) ; arrêté royal du 30 décembre 1884 ; arrêté royal n° 78 du 10 novembre 1967 ; directives 80/154/CEE et 80/155/CEE ; arrêté royal du 1er février 1991 ; loi du 13 décembre 2006 ; arrêté royal du 8 juin 2007.<br><br>Les repères viennent du dossier du projet et n’ont pas été contrôlés en ligne. À vérifier : Moniteur belge, archives de Liège et archives provinciales. Dialogues et personnages sont fictifs.';
