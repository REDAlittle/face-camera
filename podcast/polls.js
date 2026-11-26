/* Configuration partagée : présentation et page téléphone */
window.FC = {
  relay: 'https://ntfy.sh/',
  topic: function (room) { return 'gopod-premiermicro-' + room; },
  polls: {
    thermo: {
      tab: 'Thermomètre',
      question: 'À quel point êtes-vous à l’aise au micro ?',
      hint: '1 · Je fuis les micros — 10 · Je pourrais animer la matinale',
      opts: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      scale: true
    },
    frein: {
      tab: 'Mon frein',
      question: 'Qu’est-ce qui vous freine le plus ?',
      hint: 'Une seule réponse : votre frein numéro un.',
      opts: ['A', 'B', 'C', 'D', 'E', 'F'],
      labels: ['Ma voix', 'Je ne sais pas quoi dire', 'La technique', 'L’image, la caméra', 'Le temps', 'Personne ne va écouter']
    },
    q1: {
      tab: 'Quiz 1',
      question: 'Chaque mois, quelle part des 15-80 ans écoute des podcasts en France ?',
      opts: ['A', 'B', 'C'],
      labels: ['1 sur 10', '1 sur 4', 'Près de 1 sur 2'],
      correct: 'C'
    },
    q2: {
      tab: 'Quiz 2',
      question: '« Un podcast, ça s’écoute. La vidéo, c’est du bonus. »',
      opts: ['VRAI', 'FAUX'],
      labels: ['Vrai', 'Faux'],
      correct: 'FAUX'
    },
    q3: {
      tab: 'Quiz 3',
      question: 'À qui les Français font-ils le plus confiance pour une recommandation ?',
      opts: ['A', 'B', 'C', 'D'],
      labels: ['Aux journalistes', 'Aux YouTubeurs', 'Aux podcasteurs', 'Aux influenceurs'],
      correct: 'C'
    },
    q4: {
      tab: 'Quiz 4',
      question: 'Sur Apple Podcasts, combien de podcasts se sont arrêtés à 3 épisodes ou moins ?',
      opts: ['A', 'B', 'C'],
      labels: ['1 sur 10', '1 sur 4', 'Près de la moitié'],
      correct: 'C'
    },
    fmt: {
      tab: 'Mon format',
      question: 'Et vous, quel format pour démarrer ?',
      hint: 'Celui que vous tiendrez douze épisodes.',
      opts: ['S', 'I', 'D', 'T', 'R'],
      labels: ['Solo', 'Interview', 'Duo', 'Table ronde', 'Récit']
    },
    ouv: {
      tab: 'L’ouverture',
      question: 'Laquelle de ces six répliques doit ouvrir l’épisode ?',
      opts: ['A', 'B', 'C', 'D', 'E', 'F'],
      labels: [
        '« Bref : montrez votre travail, demandez des recommandations… »',
        '« Bonjour Inès, vous avez lancé votre studio il y a deux ans… »',
        '« Mon premier client, je l’ai trouvé… à la boulangerie. »',
        '« Abonnez-vous pour l’épisode 2, et écrivez-moi. »',
        '« Dans cet épisode : trois façons de trouver ses premiers clients… »',
        '« Première piste : votre entourage. Racontez-nous. »'
      ],
      correct: 'C'
    },
    rel: {
      tab: 'La relance',
      question: 'Votre invité dit : « Au début, ça a été très dur. » Quelle relance le fait le plus parler ?',
      opts: ['A', 'B', 'C', 'D'],
      labels: ['« Ah oui, je comprends. »', '« C’était dur à quel point ? »', '« Racontez-moi un moment précis où c’était dur. »', '« Et maintenant, ça va mieux ? »'],
      correct: 'C'
    }
  },
  final: [
    { q: 'Combien de décisions avant le premier épisode ?', o: ['3', '5', '7'], c: 1 },
    { q: 'Une bonne phrase de podcast commence par…', o: ['« Le podcast qui aide [qui] à [quoi]… »', '« Le meilleur podcast sur… »', '« Un podcast pour tout le monde »'], c: 0 },
    { q: 'Pour durer, ce qui compte le plus :', o: ['La fréquence', 'La régularité', 'La durée des épisodes'], c: 1 },
    { q: 'Votre invité répond en une phrase. Vous…', o: ['passez à la question suivante', 'relancez : « Par exemple ? »', 'résumez à sa place'], c: 1 },
    { q: 'Au micro, la bonne distance :', o: ['Collé au micro', 'Une main, environ 10 cm', 'Un bras'], c: 1 }
  ],
  checklist: [
    'Ma phrase de podcast, lue à voix haute',
    'Mon accroche, connue par cœur',
    'Deux questions ouvertes pour mon binôme',
    'Ma relance « Par exemple ? » prête',
    'Téléphone en mode avion',
    'Le casque sur les oreilles',
    'Une main de distance du micro',
    'Trois respirations 4-4-6, un sourire'
  ]
};
