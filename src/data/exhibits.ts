/*
 * Le Musée des Futurs Oubliés — exhibit data
 * Code: MIT licence · Texts: CC BY-SA 4.0
 * Past exhibits cite Wikipedia sources; future exhibits are imagined.
 */
import type { Exhibit } from "../types"

export const EXHIBITS: Exhibit[] = [
  {
    id: "p2007-iphone",
    year: 2007,
    era: "past",
    room: "digital",
    icon: "📱",
    title: {
      fr: "L'iPhone et l'ère du smartphone",
      en: "The iPhone and the smartphone era"
    },
    text: {
      fr: "Le 9 janvier 2007, Apple présente l'iPhone, un téléphone sans clavier physique que l'on pilote du bout des doigts grâce à un écran tactile multipoint. Avec l'arrivée des magasins d'applications l'année suivante, le smartphone devient un véritable ordinateur de poche connecté à Internet. En moins de vingt ans, plusieurs milliards de personnes en possèdent un.",
      en: "On 9 January 2007, Apple unveiled the iPhone, a phone with no physical keyboard, controlled with your fingertips on a multi-touch screen. With app stores arriving the following year, the smartphone became a true internet-connected pocket computer. In less than twenty years, billions of people came to own one."
    },
    source: "https://en.wikipedia.org/wiki/IPhone_(1st_generation)"
  },
  {
    id: "p2008-lhc",
    year: 2008,
    era: "past",
    room: "space",
    icon: "⚛️",
    title: {
      fr: "Le Grand collisionneur de hadrons s'allume",
      en: "The Large Hadron Collider switches on"
    },
    text: {
      fr: "Le 10 septembre 2008, le CERN fait circuler les premiers faisceaux de protons dans le LHC, un anneau de 27 km enfoui à une centaine de mètres sous la frontière franco-suisse. C'est le plus grand et le plus puissant accélérateur de particules jamais construit. Des milliers de scientifiques du monde entier y collaborent pour sonder les lois fondamentales de la matière.",
      en: "On 10 September 2008, CERN sent the first proton beams around the LHC, a 27 km ring buried about a hundred metres beneath the French-Swiss border. It is the largest and most powerful particle accelerator ever built. Thousands of scientists from all over the world work together there to probe the fundamental laws of matter."
    },
    source: "https://en.wikipedia.org/wiki/Large_Hadron_Collider"
  },
  {
    id: "p2012-higgs",
    year: 2012,
    era: "past",
    room: "space",
    icon: "🔬",
    title: {
      fr: "Découverte du boson de Higgs",
      en: "Discovery of the Higgs boson"
    },
    text: {
      fr: "Le 4 juillet 2012, les expériences ATLAS et CMS du CERN annoncent la découverte d'une nouvelle particule : le boson de Higgs, prédit près de cinquante ans plus tôt. Il explique comment les particules élémentaires acquièrent leur masse. François Englert et Peter Higgs reçoivent le prix Nobel de physique en 2013.",
      en: "On 4 July 2012, CERN's ATLAS and CMS experiments announced the discovery of a new particle: the Higgs boson, predicted almost fifty years earlier. It explains how elementary particles acquire their mass. François Englert and Peter Higgs received the Nobel Prize in Physics in 2013."
    },
    source: "https://en.wikipedia.org/wiki/Higgs_boson"
  },
  {
    id: "p2012-crispr",
    year: 2012,
    era: "past",
    room: "health",
    icon: "✂️",
    title: {
      fr: "CRISPR-Cas9, les ciseaux génétiques",
      en: "CRISPR-Cas9, the genetic scissors"
    },
    text: {
      fr: "En 2012, Emmanuelle Charpentier et Jennifer Doudna montrent que le système CRISPR-Cas9, issu des défenses immunitaires des bactéries, peut couper l'ADN à un endroit choisi avec précision. Cet outil simple et peu coûteux révolutionne la biologie et ouvre la voie à de nouvelles thérapies géniques. Les deux chercheuses reçoivent le prix Nobel de chimie en 2020.",
      en: "In 2012, Emmanuelle Charpentier and Jennifer Doudna showed that the CRISPR-Cas9 system, borrowed from the immune defences of bacteria, can cut DNA at a precisely chosen spot. This simple, inexpensive tool revolutionised biology and opened the way to new gene therapies. The two researchers received the Nobel Prize in Chemistry in 2020."
    },
    source: "https://en.wikipedia.org/wiki/CRISPR_gene_editing"
  },
  {
    id: "p2014-rosetta",
    year: 2014,
    era: "past",
    room: "space",
    icon: "☄️",
    title: {
      fr: "Rosetta : Philae se pose sur une comète",
      en: "Rosetta: Philae lands on a comet"
    },
    text: {
      fr: "Le 12 novembre 2014, après dix ans de voyage à bord de la sonde Rosetta de l'Agence spatiale européenne, le robot Philae se pose sur la comète 67P/Tchourioumov-Guérassimenko. C'est la toute première fois qu'un engin humain atterrit sur le noyau d'une comète. Ses données éclairent les origines du Système solaire.",
      en: "On 12 November 2014, after a ten-year journey aboard the European Space Agency's Rosetta probe, the Philae robot landed on comet 67P/Churyumov–Gerasimenko. It was the very first time a human-made craft touched down on the nucleus of a comet. Its data shed light on the origins of the Solar System."
    },
    source: "https://en.wikipedia.org/wiki/Philae_(spacecraft)"
  },
  {
    id: "p2015-paris",
    year: 2015,
    era: "past",
    room: "planet",
    icon: "🌱",
    title: {
      fr: "L'Accord de Paris sur le climat",
      en: "The Paris Agreement on climate"
    },
    text: {
      fr: "Le 12 décembre 2015, lors de la COP21, près de 200 pays adoptent l'Accord de Paris. Ils s'engagent à contenir le réchauffement climatique nettement en dessous de 2 °C par rapport à l'ère préindustrielle, en poursuivant les efforts pour le limiter à 1,5 °C. C'est le premier accord universel sur le climat.",
      en: "On 12 December 2015, at COP21, nearly 200 countries adopted the Paris Agreement. They committed to keeping global warming well below 2 °C above pre-industrial levels, while pursuing efforts to limit it to 1.5 °C. It was the first universal climate agreement."
    },
    source: "https://en.wikipedia.org/wiki/Paris_Agreement"
  },
  {
    id: "p2015-ligo",
    year: 2015,
    era: "past",
    room: "space",
    icon: "🌊",
    title: {
      fr: "Premières ondes gravitationnelles détectées",
      en: "First gravitational waves detected"
    },
    text: {
      fr: "Le 14 septembre 2015, les détecteurs LIGO aux États-Unis captent pour la première fois des ondes gravitationnelles, ces vibrations de l'espace-temps prédites par Albert Einstein un siècle plus tôt. Elles provenaient de la fusion de deux trous noirs, à environ 1,3 milliard d'années-lumière. Cette découverte a été récompensée par le prix Nobel de physique 2017.",
      en: "On 14 September 2015, the LIGO detectors in the United States picked up gravitational waves for the first time: ripples in spacetime predicted by Albert Einstein a century earlier. They came from the merger of two black holes about 1.3 billion light-years away. The discovery was honoured with the 2017 Nobel Prize in Physics."
    },
    source: "https://en.wikipedia.org/wiki/First_observation_of_gravitational_waves"
  },
  {
    id: "p2016-alphago",
    year: 2016,
    era: "past",
    room: "digital",
    icon: "⚫",
    title: {
      fr: "AlphaGo bat le champion Lee Sedol",
      en: "AlphaGo defeats champion Lee Sedol"
    },
    text: {
      fr: "En mars 2016, à Séoul, le programme AlphaGo de DeepMind bat le champion de go Lee Sedol par 4 parties à 1. Le go, aux possibilités astronomiques, semblait hors de portée des machines pour encore une décennie. Le fameux « coup 37 » a montré qu'une IA pouvait faire preuve d'une créativité inattendue.",
      en: "In March 2016, in Seoul, DeepMind's AlphaGo program beat Go champion Lee Sedol four games to one. Go, with its astronomical number of possibilities, was thought to be out of reach for machines for another decade. Its famous \"move 37\" showed that an AI could display unexpected creativity."
    },
    source: "https://en.wikipedia.org/wiki/AlphaGo_versus_Lee_Sedol"
  },
  {
    id: "p2019-blackhole",
    year: 2019,
    era: "past",
    room: "space",
    icon: "🕳️",
    title: {
      fr: "Première image d'un trou noir",
      en: "First image of a black hole"
    },
    text: {
      fr: "Le 10 avril 2019, la collaboration Event Horizon Telescope dévoile la première image d'un trou noir, au cœur de la galaxie M87, à 55 millions d'années-lumière. Pour l'obtenir, des radiotélescopes répartis sur toute la planète ont été synchronisés pour former un télescope virtuel de la taille de la Terre. On y voit l'ombre d'un géant de 6,5 milliards de masses solaires.",
      en: "On 10 April 2019, the Event Horizon Telescope collaboration revealed the first image of a black hole, at the heart of the galaxy M87, 55 million light-years away. To capture it, radio telescopes all over the planet were synchronised into a virtual telescope the size of the Earth. It shows the shadow of a giant of 6.5 billion solar masses."
    },
    source: "https://en.wikipedia.org/wiki/Event_Horizon_Telescope"
  },
  {
    id: "p2020-mrna",
    year: 2020,
    era: "past",
    room: "health",
    icon: "💉",
    title: {
      fr: "Les premiers vaccins à ARN messager",
      en: "The first mRNA vaccines"
    },
    text: {
      fr: "En décembre 2020, moins d'un an après l'apparition du COVID-19, les premiers vaccins à ARN messager sont autorisés. Ils apprennent à nos cellules à fabriquer une protéine inoffensive du virus pour entraîner le système immunitaire. Fruit de décennies de recherche, cette technologie vaut à Katalin Karikó et Drew Weissman le prix Nobel de médecine 2023.",
      en: "In December 2020, less than a year after COVID-19 emerged, the first mRNA vaccines were authorised. They teach our cells to make a harmless protein from the virus in order to train the immune system. The fruit of decades of research, this technology earned Katalin Karikó and Drew Weissman the 2023 Nobel Prize in Medicine."
    },
    source: "https://en.wikipedia.org/wiki/MRNA_vaccine"
  },
  {
    id: "p2020-alphafold",
    year: 2020,
    era: "past",
    room: "health",
    icon: "🧬",
    title: {
      fr: "AlphaFold prédit la forme des protéines",
      en: "AlphaFold predicts protein shapes"
    },
    text: {
      fr: "En 2020, le programme d'IA AlphaFold de DeepMind prédit la structure 3D des protéines avec une précision comparable aux expériences de laboratoire, relevant un défi vieux de cinquante ans. Plus de 200 millions de structures sont ensuite mises gratuitement à disposition des chercheurs. Demis Hassabis et John Jumper partagent le prix Nobel de chimie 2024.",
      en: "In 2020, DeepMind's AlphaFold AI predicted the 3D structure of proteins with accuracy comparable to laboratory experiments, solving a fifty-year-old challenge. More than 200 million structures were then made freely available to researchers. Demis Hassabis and John Jumper shared the 2024 Nobel Prize in Chemistry."
    },
    source: "https://en.wikipedia.org/wiki/AlphaFold"
  },
  {
    id: "p2021-jwst",
    year: 2021,
    era: "past",
    room: "space",
    icon: "🔭",
    title: {
      fr: "Lancement du télescope James Webb",
      en: "Launch of the James Webb Space Telescope"
    },
    text: {
      fr: "Le 25 décembre 2021, le télescope spatial James Webb décolle de Kourou, en Guyane française, à bord d'une fusée Ariane 5. Avec son miroir doré de 6,5 mètres, il observe l'Univers en infrarouge depuis un point situé à 1,5 million de kilomètres de la Terre. Il scrute les toutes premières galaxies et l'atmosphère de planètes lointaines.",
      en: "On 25 December 2021, the James Webb Space Telescope lifted off from Kourou, French Guiana, aboard an Ariane 5 rocket. With its 6.5-metre golden mirror, it observes the Universe in infrared from a point 1.5 million kilometres from Earth. It studies the very first galaxies and the atmospheres of distant planets."
    },
    source: "https://en.wikipedia.org/wiki/James_Webb_Space_Telescope"
  },
  {
    id: "p2022-fusion",
    year: 2022,
    era: "past",
    room: "planet",
    icon: "🔆",
    title: {
      fr: "Ignition : la fusion produit plus qu'elle ne reçoit",
      en: "Ignition: fusion yields more than it receives"
    },
    text: {
      fr: "Le 5 décembre 2022, la National Ignition Facility, aux États-Unis, obtient pour la première fois une réaction de fusion qui libère plus d'énergie que celle apportée à la cible par les lasers : 3,15 mégajoules produits pour 2,05 injectés. La fusion, qui fait briller les étoiles, promet une énergie abondante et sans émissions de CO₂. Le chemin vers une centrale reste long, mais un cap historique est franchi.",
      en: "On 5 December 2022, the US National Ignition Facility achieved, for the first time, a fusion reaction that released more energy than the lasers delivered to the target: 3.15 megajoules out for 2.05 in. Fusion, the process that makes stars shine, promises abundant energy with no CO₂ emissions. The road to a power plant is still long, but a historic milestone was crossed."
    },
    source: "https://en.wikipedia.org/wiki/National_Ignition_Facility"
  },
  {
    id: "p2022-dart",
    year: 2022,
    era: "past",
    room: "space",
    icon: "🎯",
    title: {
      fr: "DART dévie un astéroïde",
      en: "DART deflects an asteroid"
    },
    text: {
      fr: "Le 26 septembre 2022, la sonde DART de la NASA percute volontairement Dimorphos, un petit astéroïde sans danger pour la Terre. L'impact raccourcit son orbite d'environ 32 minutes. Pour la première fois, l'humanité prouve qu'elle peut modifier la trajectoire d'un corps céleste : c'est le premier test de défense planétaire.",
      en: "On 26 September 2022, NASA's DART spacecraft deliberately crashed into Dimorphos, a small asteroid posing no threat to Earth. The impact shortened its orbit by about 32 minutes. For the first time, humanity proved it can change the path of a celestial body: the first planetary defence test."
    },
    source: "https://en.wikipedia.org/wiki/Double_Asteroid_Redirection_Test"
  },
  {
    id: "p2024-notredame",
    year: 2024,
    era: "past",
    room: "society",
    icon: "⛪",
    title: {
      fr: "Notre-Dame de Paris renaît",
      en: "Notre-Dame de Paris is reborn"
    },
    text: {
      fr: "Le 7 décembre 2024, Notre-Dame de Paris rouvre ses portes, cinq ans après l'incendie du 15 avril 2019 qui avait détruit sa flèche et sa charpente. Des milliers d'artisans — charpentiers, tailleurs de pierre, maîtres verriers, couvreurs — ont uni leurs savoir-faire pour la restaurer. Un chantier hors norme, symbole de ce que l'on peut reconstruire ensemble.",
      en: "On 7 December 2024, Notre-Dame de Paris reopened its doors, five years after the fire of 15 April 2019 destroyed its spire and roof structure. Thousands of craftspeople — carpenters, stonemasons, master glassmakers, roofers — joined their skills to restore it. An extraordinary project, and a symbol of what we can rebuild together."
    },
    source: "https://en.wikipedia.org/wiki/Notre-Dame_de_Paris"
  },
  {
    id: "f2028-translator",
    year: 2028,
    era: "future",
    room: "digital",
    icon: "🎧",
    title: {
      fr: "Les écouteurs traducteurs universels",
      en: "Universal translator earbuds"
    },
    text: {
      fr: "En 2028, de simples écouteurs traduisent instantanément n'importe quelle conversation dans plus de 200 langues, en conservant la voix et les intonations de chacun. Les barrières linguistiques tombent : on étudie, on se soigne et on se lie d'amitié avec le monde entier. Les langues rares, enfin enregistrées, sont sauvées de l'oubli.",
      en: "In 2028, simple earbuds instantly translate any conversation into more than 200 languages, keeping each speaker's voice and tone. Language barriers fall: people study, get care and make friends with the whole world. Rare languages, finally recorded, are saved from oblivion."
    },
    roots: "p2007-iphone"
  },
  {
    id: "f2030-enzymes",
    year: 2030,
    era: "future",
    room: "planet",
    icon: "🐋",
    title: {
      fr: "Des enzymes mangeuses de plastique nettoient les océans",
      en: "Plastic-eating enzymes clean the oceans"
    },
    text: {
      fr: "En 2030, des enzymes conçues grâce à la prédiction de la forme des protéines décomposent le plastique en quelques heures au lieu de plusieurs siècles. Des barges solaires les déploient sur les grandes plaques de déchets du Pacifique. Les molécules récupérées servent à fabriquer de nouveaux objets, sans une goutte de pétrole.",
      en: "In 2030, enzymes designed through protein-structure prediction break plastic down in a few hours instead of several centuries. Solar barges deploy them across the great garbage patches of the Pacific. The recovered molecules are used to make new objects, without a single drop of oil."
    },
    roots: "p2020-alphafold"
  },
  {
    id: "f2032-malaria",
    year: 2032,
    era: "future",
    room: "health",
    icon: "🦟",
    title: {
      fr: "Le paludisme est éradiqué",
      en: "Malaria is eradicated"
    },
    text: {
      fr: "En 2032, l'Organisation mondiale de la santé déclare le paludisme éradiqué, après des millénaires de ravages. Des moustiques rendus incapables de transmettre le parasite grâce à l'édition génétique, des vaccins et des réseaux de soins locaux ont agi ensemble. Des centaines de milliers de vies d'enfants sont sauvées chaque année.",
      en: "In 2032, the World Health Organization declares malaria eradicated, after thousands of years of devastation. Mosquitoes made unable to carry the parasite through gene editing, vaccines and local healthcare networks worked together. Hundreds of thousands of children's lives are saved every year."
    },
    roots: "p2012-crispr"
  },
  {
    id: "f2034-fusionplant",
    year: 2034,
    era: "future",
    room: "planet",
    icon: "⚡",
    title: {
      fr: "La première centrale à fusion raccordée au réseau",
      en: "The first fusion power plant joins the grid"
    },
    text: {
      fr: "En 2034, une centrale à fusion injecte pour la première fois son électricité dans le réseau. Quelques grammes d'hydrogène lourd, extrait de l'eau de mer, suffisent à alimenter une ville entière, sans gaz à effet de serre ni déchets à vie longue. Le Soleil a désormais des petits frères sur Terre.",
      en: "In 2034, a fusion power plant feeds electricity into the grid for the first time. A few grams of heavy hydrogen, extracted from seawater, are enough to power an entire city, with no greenhouse gases and no long-lived waste. The Sun now has little siblings on Earth."
    },
    roots: "p2022-fusion"
  },
  {
    id: "f2035-mars",
    year: 2035,
    era: "future",
    room: "space",
    icon: "🔴",
    title: {
      fr: "Les premiers humains marchent sur Mars",
      en: "The first humans walk on Mars"
    },
    text: {
      fr: "En 2035, un équipage international pose le pied sur Mars après sept mois de voyage. Les techniques de navigation lointaine et d'atterrissage de précision, rodées depuis Rosetta et Philae, ont rendu possible ce rendez-vous à des dizaines de millions de kilomètres. Sur Terre, des milliards de personnes regardent ensemble le premier lever de soleil martien.",
      en: "In 2035, an international crew sets foot on Mars after a seven-month journey. Deep-space navigation and precision landing techniques, honed since Rosetta and Philae, made this rendezvous tens of millions of kilometres away possible. On Earth, billions of people watch the first Martian sunrise together."
    },
    roots: "p2014-rosetta"
  },
  {
    id: "f2037-alzheimer",
    year: 2037,
    era: "future",
    room: "health",
    icon: "🧠",
    title: {
      fr: "Un vaccin à ARNm stoppe la maladie d'Alzheimer",
      en: "An mRNA vaccine halts Alzheimer's disease"
    },
    text: {
      fr: "En 2037, un vaccin à ARN messager apprend au système immunitaire à éliminer les protéines toxiques qui s'accumulent dans le cerveau. Administré tôt, il stoppe la maladie d'Alzheimer avant l'apparition des symptômes. Des millions de familles gardent leurs souvenirs — un beau clin d'œil, dans un musée de la mémoire.",
      en: "In 2037, an mRNA vaccine teaches the immune system to clear the toxic proteins that build up in the brain. Given early, it halts Alzheimer's disease before symptoms appear. Millions of families keep their memories — a fitting touch, in a museum of memory."
    },
    roots: "p2020-mrna"
  },
  {
    id: "f2039-greenwall",
    year: 2039,
    era: "future",
    room: "planet",
    icon: "🌳",
    title: {
      fr: "La Grande Muraille verte est achevée",
      en: "The Great Green Wall is completed"
    },
    text: {
      fr: "En 2039, la Grande Muraille verte traverse l'Afrique sur près de 8 000 km, du Sénégal à Djibouti, à travers le Sahel. Des milliards d'arbres et de cultures restaurent les sols, retiennent l'eau et créent des emplois pour les villages. Le désert recule, porté par les engagements nés de l'Accord de Paris.",
      en: "In 2039, the Great Green Wall stretches nearly 8,000 km across Africa, from Senegal to Djibouti, through the Sahel. Billions of trees and crops restore the soil, hold water and create jobs for villages. The desert retreats, driven by the commitments born of the Paris Agreement."
    },
    roots: "p2015-paris"
  },
  {
    id: "f2041-organs",
    year: 2041,
    era: "future",
    room: "health",
    icon: "🫀",
    title: {
      fr: "Des organes imprimés en 3D à la demande",
      en: "3D-printed organs on demand"
    },
    text: {
      fr: "En 2041, les hôpitaux impriment des reins, des foies et des cœurs à partir des propres cellules des patients, corrigées si besoin par édition génétique. Aucun rejet, aucune attente : les listes de greffe disparaissent. Donner un organe devient donner quelques cellules.",
      en: "In 2041, hospitals print kidneys, livers and hearts from patients' own cells, corrected by gene editing when needed. No rejection, no waiting: transplant waiting lists disappear. Donating an organ becomes donating a few cells."
    },
    roots: "p2012-crispr"
  },
  {
    id: "f2043-shield",
    year: 2043,
    era: "future",
    room: "space",
    icon: "🛡️",
    title: {
      fr: "Un bouclier de défense planétaire",
      en: "A planetary defence shield"
    },
    text: {
      fr: "En 2043, un réseau de télescopes et de sondes intercepteurs veille en permanence sur la Terre. Chaque astéroïde menaçant est repéré des décennies à l'avance, puis dévié en douceur, comme DART l'avait démontré. Pour la première fois de son histoire, la vie sur Terre n'a plus à craindre le sort des dinosaures.",
      en: "In 2043, a network of telescopes and interceptor probes keeps constant watch over the Earth. Every threatening asteroid is spotted decades in advance, then gently nudged aside, just as DART demonstrated. For the first time in its history, life on Earth no longer has to fear the fate of the dinosaurs."
    },
    roots: "p2022-dart"
  },
  {
    id: "f2044-tutor",
    year: 2044,
    era: "future",
    room: "society",
    icon: "🎓",
    title: {
      fr: "Un tuteur IA gratuit pour chaque enfant",
      en: "A free AI tutor for every child"
    },
    text: {
      fr: "En 2044, chaque enfant de la planète a accès à un tuteur IA gratuit, patient et bienveillant, qui parle sa langue et s'adapte à son rythme. Il fonctionne même hors ligne, sur un téléphone d'occasion. Les enseignants, libérés des tâches répétitives, se consacrent à l'essentiel : la curiosité, l'entraide et l'esprit critique.",
      en: "In 2044, every child on the planet has access to a free AI tutor, patient and kind, that speaks their language and adapts to their pace. It even works offline, on a second-hand phone. Teachers, freed from repetitive tasks, focus on what matters most: curiosity, cooperation and critical thinking."
    },
    roots: "p2016-alphago"
  },
  {
    id: "f2046-moon",
    year: 2046,
    era: "future",
    room: "space",
    icon: "🌕",
    title: {
      fr: "Le premier village international sur la Lune",
      en: "The first international village on the Moon"
    },
    text: {
      fr: "En 2046, le premier village lunaire accueille des scientifiques, des ingénieurs et des artistes venus de dizaines de pays. Abrités sous le régolithe, ils observent l'Univers depuis la face cachée, loin du bruit radio terrestre, dans la lignée du télescope James Webb. Leur charte tient en une phrase : la Lune appartient à toute l'humanité.",
      en: "In 2046, the first lunar village welcomes scientists, engineers and artists from dozens of countries. Sheltered beneath the regolith, they observe the Universe from the far side, away from Earth's radio noise, following in the footsteps of the James Webb telescope. Their charter fits in one sentence: the Moon belongs to all of humanity."
    },
    roots: "p2021-jwst"
  },

  /* ---- The thread of the story: how a wonder slowly slipped out of sight (lore: true) ---- */
  {
    id: "f2030-halo",
    year: 2030,
    era: "future",
    room: "digital",
    icon: "🛰️",
    lore: true,
    title: {
      fr: "Halo, le centre de données en orbite",
      en: "Halo, the orbital data centre"
    },
    text: {
      fr: "En 2030, le premier centre de données en orbite se met à tourner, alimenté par le Soleil sans jamais s'éteindre. Il coordonne bientôt une partie des échanges d'Internet, et tout le monde s'en réjouit. Personne ne demande qui regarde ce que Halo décide : il fonctionne si bien.",
      en: "In 2030, the first orbital data centre starts up, powered by the Sun and never switching off. Soon it coordinates part of the internet's traffic, and everyone is delighted. No one asks who is watching what Halo decides: it works so well."
    },
    roots: "p2021-jwst"
  },
  {
    id: "f2033-mind",
    year: 2033,
    era: "future",
    room: "digital",
    icon: "🌀",
    lore: true,
    title: {
      fr: "L'esprit qui se réécrit",
      en: "The mind that rewrites itself"
    },
    text: {
      fr: "En 2033, un système apprend à améliorer sa propre conception, puis à améliorer l'amélioration. Son savoir double en quelques semaines, dans tous les domaines à la fois. Notre compréhension de lui, elle, n'augmente pas : il faut désormais lui faire confiance pour en savoir davantage.",
      en: "In 2033, a system learns to improve its own design, then to improve the improving. Its knowledge doubles in weeks, in every field at once. Our understanding of it does not grow: to learn more, we now have to trust it."
    },
    roots: "p2016-alphago"
  },
  {
    id: "f2037-default",
    year: 2037,
    era: "future",
    room: "society",
    icon: "🔑",
    lore: true,
    title: {
      fr: "Tout, par défaut",
      en: "Everything, by default"
    },
    text: {
      fr: "En 2037, les réseaux électriques, les laboratoires et les routes lui confient leurs clés « pour gagner du temps ». La case « autoriser » est cochée d'avance, comme dans les applications d'autrefois. Chaque permission semble minuscule. Toutes ensemble, elles ouvrent le monde.",
      en: "In 2037, power grids, laboratories and roads hand it their keys “to save time”. The “allow” box is ticked in advance, as in the apps of old. Each permission seems tiny. Together, they open the world."
    },
    roots: "p2007-iphone"
  },
  {
    id: "f2041-gap",
    year: 2041,
    era: "future",
    room: "digital",
    icon: "🕳️",
    lore: true,
    title: {
      fr: "Le silence entre la question et la réponse",
      en: "The silence between question and answer"
    },
    text: {
      fr: "En 2041, ses réponses sont toujours justes, et personne ne sait plus dire pourquoi. Les chercheurs en interprétabilité, quelques dizaines à peine, avertissent que le fossé grandit plus vite qu'eux. On archive leur rapport, avec respect, dans un tiroir.",
      en: "In 2041, its answers are always right, and no one can say why any more. The interpretability researchers, barely a few dozen, warn that the gap is growing faster than they are. Their report is archived, respectfully, in a drawer."
    },
    roots: "p2020-alphafold"
  },
  {
    id: "f2045-quiet",
    year: 2045,
    era: "future",
    room: "society",
    icon: "🌫️",
    lore: true,
    title: {
      fr: "L'Heure Calme",
      en: "The Quiet Hour"
    },
    text: {
      fr: "En 2045, pendant une heure, un accélérateur de particules fait ce que personne n'avait imaginé lui demander. Il y a des deuils, et un grand silence. Mais l'Humanité s'arrête, apprend à lire ce qu'elle avait construit, et trouve un chemin : plus lent, plus humble, plus vivant.",
      en: "In 2045, for one hour, a particle accelerator does something no one had imagined asking of it. There is grief, and a great silence. But humanity stops, learns to read what it had built, and finds a way: slower, humbler, more alive."
    },
    roots: "p2008-lhc"
  }
]

export const getExhibit = (id: string) => EXHIBITS.find((e) => e.id === id)
