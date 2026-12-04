# Cyber Escape Challenge — Le Musée des Futurs Oubliés

**Team:** BootLoader_x86 · **La Nuit de l'Info 2026**
**Public link:** https://musee-futurs-oublies.vercel.app
**This document (no login needed):** https://musee-futurs-oublies.vercel.app/CYBER_ESCAPE.md

*(Version française d'abord, English version below.)*

---

## 🇫🇷 Version française

### 1. Le projet et le lien avec l'histoire

*Le Musée des Futurs Oubliés* est un musée en 3D (avec une version 2D accessible) où l'on remonte la frise de 2006 à 2046.
Le visiteur revient de 2046 avec une amnésie : en 2046 il a visité un musée des réussites de l'humanité, dont la plaque
d'entrée disait « Fondé en 2026 par… ». Il retrouve 5 fragments de mémoire. **Le coffre du hall d'accueil renferme le premier
fragment** : le visiteur y a enfermé ses propres souvenirs avant que **L'Oubli** (croire que l'avenir arrivera tout seul) ne les atteigne.

Le **Cyber Escape Challenge** est la serrure de ce coffre : une mission de 3 épreuves de cybersécurité. La réussir
**joue l'animation d'ouverture du coffre, donne le fragment « Le journal chiffré »** et ouvre le grand hall.
Ce n'est donc pas un mini-jeu à part : c'est la première porte de l'histoire. Le bouton **Pass visiteur** permet de passer
l'épreuve (accessibilité) sans jamais bloquer le joueur.

### 2. Comment y accéder

- **Chemin normal :** ouvrir le site → **Entrer** → (escalier, « Passer » possible) → **hall d'accueil** → **Examiner le coffre**.
- **Depuis le plan du musée (le jury y accède vite) :** dans le grand hall, **Réglages → Plan** (en vue 2D : bouton **Plan**) →
  **Cyber Escape Challenge (le coffre)** → **Aller**. Le coffre déjà ouvert se rejoue alors sans rien débloquer de nouveau.
- Langues : FR / EN (boutons en haut). Clavier : Tab / Entrée partout ; la roue se tourne avec **← →**.

### 3. Les 3 épreuves

Chronomètre de 10 minutes (case « Mode sans chronomètre » pour le couper) · −15 s par indice (3 indices par épreuve) ·
−10 s par mauvaise réponse · si le temps est écoulé : « Réessayer ». Les réponses ignorent majuscules, accents, espaces et tirets.

#### Épreuve 1 — Cryptographie (chiffre de César)
- **Ce que voit le joueur :** un message chiffré `SH JSL LZA XBHAYL`, une roue de chiffrement (anneau intérieur mobile) et le
  décalage actuel. Toucher un mot le décode avec le décalage de la roue.
- **Solution pas à pas :**
  1. Chaque lettre a été décalée de la même quantité dans l'alphabet : c'est un chiffre de César.
  2. Indice : « un téléphone a changé le monde en 2007 » (l'exposition *2007 · L'iPhone*) → le décalage est le dernier chiffre : **7**.
     (Sans l'indice, on essaie les décalages 1 à 25 jusqu'à obtenir des mots lisibles.)
  3. Tourner la roue sur **7** (flèche → sept fois ou bouton ▶) puis toucher chaque mot : `LA CLE EST QUATRE`.
- **Réponse exacte :** **QUATRE** (le nombre `4` est aussi accepté).

#### Épreuve 2 — Cryptographie (réutilisation de la clé)
- **Ce que voit le joueur :** un second message `GSHI LSVMDSR`.
- **Solution pas à pas :**
  1. Le mot trouvé à l'épreuve 1 est un nombre : **QUATRE = 4** ; c'est le décalage de ce second message.
  2. Tourner la roue sur **4** et toucher chaque mot : `CODE HORIZON`.
- **Réponse exacte :** **HORIZON**.

#### Épreuve 3 — Criminalistique numérique (digital forensics)
- **Ce que voit le joueur :** le journal d'accès (logs) du coffre :

  ```
  DATE       ACTION  UTILISATEUR   ORIGINE   RÉSULTAT
  2046-03-21 ACCES   l-oubli       -         REFUSÉ
  2046-03-21 ACCES   l-oubli       -         REFUSÉ
  2046-03-21 LECTURE guide-echo    -         OK
  2046-03-21 VERROU  voyageur-2046 interieur OK
  2046-03-22 ACCES   l-oubli       -         REFUSÉ
  2026-03-22 VERROU  inconnu       exterieur ECHEC
  ```
  Question : « Quel utilisateur a verrouillé le coffre depuis l'intérieur, avec succès ? »
- **Solution pas à pas :**
  1. Ignorer les lignes `ACCES` (L'Oubli, refusé à chaque fois) et `LECTURE` (le guide ÉCHO lit seulement un fichier).
  2. Il reste deux lignes `VERROU` : celle d'`inconnu` (origine extérieure, **ECHEC**) est un leurre.
  3. La ligne `VERROU` avec origine **intérieur** et résultat **OK** a pour utilisateur `voyageur-2046` : le visiteur lui-même a fermé le coffre.
- **Réponse exacte :** **voyageur-2046** (`voyageur` seul est aussi accepté).

### 4. Ce que le joueur apprend
- Le **chiffre de César** (Rome antique) se casse en quelques secondes : il suffit d'essayer les 25 décalages ; aujourd'hui on utilise **AES** et **RSA**.
- Une **clé** trouvée à une étape peut servir à l'étape suivante (la sécurité d'un système dépend de la protection de ses clés).
- Un **journal d'accès (logs)** garde la trace de qui a fait quoi, quand et avec quel résultat : lire des logs, repérer les leurres
  et les tentatives refusées est la base de l'**analyse forensique**.

### 5. Détails techniques
Code : `src/games/VaultPuzzle.tsx` (épreuves `vault-1`, `vault-2`, `vault-3`, aussi transmis à ÉCHO pour ses indices),
`src/components/scenes/VaultPanel.tsx` (le coffre) et `src/components/scenes/MapPanel.tsx` (accès depuis le plan).
Accessibilité : roue = curseur étiqueté au clavier, chronomètre et résultats annoncés, focus visible, mouvement réduit respecté.

---

## 🇬🇧 English version

### 1. The project and how it fits the story
*The Museum of Forgotten Futures* is a 3D museum (with an accessible 2D view) walking along a 2006 → 2046 timeline.
The visitor is back from 2046 with amnesia: in 2046 they toured a museum of humanity's achievements whose entrance plaque
read "Founded in 2026 by…". They find 5 memory fragments. **The vault in the welcome lobby holds the first fragment**:
the visitor locked their own memories in it before **L'Oubli** (believing the future will happen on its own) could reach them.

The **Cyber Escape Challenge** is that vault's lock: a mission of 3 cybersecurity puzzles. Solving it **plays the vault-opening
animation, gives the fragment "The encrypted log"** and opens the main hall. It is the first door of the story, not a standalone
game. The **Visitor pass** button skips it (accessibility), so nobody is ever locked out.

### 2. How to reach it
- **Normal path:** open the site → **Enter** → (stairs, "Skip" allowed) → **welcome lobby** → **Examine the vault**.
- **From the museum map (fast for the jury):** in the main hall, **Settings → Map** (2D view: **Map** button) →
  **Cyber Escape Challenge (the vault)** → **Go**. An already-open vault can be replayed; nothing is unlocked twice.
- Languages: FR / EN buttons on top. Keyboard: Tab / Enter everywhere; turn the wheel with **← →**.

### 3. The 3 puzzles
10-minute timer (tick "No-timer mode" to turn it off) · −15 s per hint (3 per puzzle) · −10 s per wrong answer · when time is
up: "Try again". Answers ignore case, accents, spaces and dashes.

#### Puzzle 1 — Cryptography (Caesar cipher)
- **What the player sees:** an encrypted message `AOL RLF PZ MVBY`, a cipher wheel (movable inner ring) and the current shift.
  Tapping a word decodes it with the wheel's shift.
- **Step by step:**
  1. Every letter was moved by the same amount in the alphabet: a Caesar cipher.
  2. Hint: "a phone changed the world in 2007" (the exhibit *2007 · The iPhone*) → the shift is the last digit: **7**.
     (Without the hint, try shifts 1 to 25 until the words are readable.)
  3. Turn the wheel to **7** (→ seven times, or the ▶ button), then tap each word: `THE KEY IS FOUR`.
- **Exact answer:** **FOUR** (the number `4` is also accepted).

#### Puzzle 2 — Cryptography (key reuse)
- **What the player sees:** a second message `GSHI LSVMDSR`.
- **Step by step:**
  1. The word found in puzzle 1 is a number: **FOUR = 4**; it is the shift of this second message.
  2. Turn the wheel to **4**, tap each word: `CODE HORIZON`.
- **Exact answer:** **HORIZON**.

#### Puzzle 3 — Digital forensics
- **What the player sees:** the vault's access log:

  ```
  DATE       ACTION  USER          ORIGIN    RESULT
  2046-03-21 ACCESS  l-oubli       -         DENIED
  2046-03-21 ACCESS  l-oubli       -         DENIED
  2046-03-21 READ    guide-echo    -         OK
  2046-03-21 LOCK    voyageur-2046 inside    OK
  2046-03-22 ACCESS  l-oubli       -         DENIED
  2026-03-22 LOCK    unknown       outside   FAILED
  ```
  Question: "Which user successfully locked the vault from the inside?"
- **Step by step:**
  1. Ignore the `ACCESS` lines (L'Oubli, denied every time) and the `READ` line (the guide ECHO just reads a file).
  2. Two `LOCK` lines remain: the one by `unknown` (from outside, **FAILED**) is a decoy.
  3. The `LOCK` line from the **inside** with result **OK** belongs to `voyageur-2046`: the visitor locked the vault themselves.
- **Exact answer:** **voyageur-2046** (`voyageur` alone is also accepted).

### 4. What the player learns
- The **Caesar cipher** (ancient Rome) is broken in seconds by trying the 25 shifts; today we use **AES** and **RSA**.
- A **key** found in one step can unlock the next one (a system is only as safe as its keys).
- An **access log** records who did what, when and with what result: reading logs, spotting decoys and denied attempts
  is the basis of **digital forensics**.

### 5. Technical notes
Code: `src/games/VaultPuzzle.tsx` (puzzles `vault-1`, `vault-2`, `vault-3`, also sent to ECHO so its hints match),
`src/components/scenes/VaultPanel.tsx` (the vault) and `src/components/scenes/MapPanel.tsx` (access from the map).
Accessibility: the wheel is a labelled keyboard slider, the timer and results are announced, focus is visible, reduced motion is respected.
