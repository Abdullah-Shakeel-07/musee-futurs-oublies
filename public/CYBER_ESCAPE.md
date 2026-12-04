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

Un seul chronomètre de 10 minutes pour les 3 épreuves (case « Mode sans chronomètre » pour le couper) · −15 s par indice
(3 indices par épreuve ; l'épreuve 2 en a 3 pour chacune de ses 2 étapes) · −10 s par mauvaise réponse · si le temps est écoulé :
« Réessayer » (retour à l'épreuve 1). Épreuves 1 et 3 : la réponse ignore majuscules, accents, espaces et tirets.
En haut : « Opération Mnémosyne », le texte de mission et les « Anneaux du coffre » (0/3 → 1/3 → 2/3 à chaque épreuve réussie).

#### Épreuve 1 — Cryptographie (chiffre de César) · « Le ticket de 2046 »
- **Ce que voit le joueur :** « Épreuve 1 sur 3 · Cryptographie · Le ticket de 2046 ». Un ticket « MUSÉE DES FUTURS OUBLIÉS · 2046 »
  (« Trouvé dans ta poche · message imprimé au dos ») portant le message chiffré `FY GIN XY JUMMY YMN GHYGIMSHY`, la mention
  « ENTRÉE · 1 PERSONNE · Décale du nombre d'années que tu as traversées. », une roue de chiffrement (anneau intérieur mobile,
  départ sur le décalage 0), ◀ / ▶, le décalage actuel et un **décodage en direct** de tout le message.
- **Solution pas à pas :**
  1. Chaque lettre a été décalée de la même quantité dans l'alphabet : c'est un chiffre de César.
  2. Indice : le voyage va de 2026 à 2046, soit **20** années traversées = le décalage.
     (Sans l'indice, on essaie les décalages 1 à 25 jusqu'à obtenir des mots lisibles.)
  3. Tourner la roue sur **20** (flèche → vingt fois ou bouton ▶) : le décodage en direct affiche `LE MOT DE PASSE EST MNEMOSYNE`.
- **Réponse exacte :** **MNEMOSYNE** (majuscules/minuscules et accents ignorés ; aucune autre réponse n'est acceptée).
- **Indices du jeu (−15 s chacun) :** 1) le ticket est chiffré par décalage, la roue permet de revenir en arrière ; 2) « Ton voyage va de
  2026 à 2046. Combien d'années as-tu traversées ? » ; 3) « Mets la roue sur 20 : le message devient lisible. Le mot de passe est son dernier mot. »

#### Épreuve 2 — Criminalistique numérique · « Les traces de l'intrus »
- **Ce que voit le joueur :** « Épreuve 2 sur 3 · Criminalistique numérique · Les traces de l'intrus » avec deux étapes affichées
  (« Trouve l'adresse IP de l'intrus dans le journal. » puis « Décode son message caché pour connaître son identifiant. »).
  Un terminal `archive-access.log` de **31 lignes** (colonnes Heure, IP, Méthode, Chemin, Code, User-agent), avec un filtre IP, un
  filtre Méthode (ALL / GET / POST / DELETE), « Réinitialiser » et un tri par Heure / IP / Méthode (clic sur l'en-tête). Une note
  « Décodeur Base64 » (zone de texte + résultat). Contenu du journal :
  - **20 lignes normales** (visiteurs et bornes) entre `02:41:00` et `03:57:23`, IP `192.0.2.14`, `192.0.2.31`, `198.51.100.7`,
    `198.51.100.23`, `192.0.2.88`, `198.51.100.61`, méthodes GET (une seule POST), chemins `/exhibits/…`, `/memories/…`, `/health`…
  - **1 leurre de maintenance** : `03:48:09  192.0.2.88  DELETE  /cache/tmp  200  MuseumKiosk/3.2 (hall-2)`.
  - **10 lignes de l'intrus**, toutes `DELETE`, code `204`, entre `03:14:02` et `03:14:47` (une toutes les 5 s), IP **203.0.113.46**,
    chemins `/memories/1987`, `1994`, `1999`, `2003`, `2008`, `2012`, `2019`, `2024`, `2031`, `2037`, user-agent
    `Oubli/1.0 (tok=b3VibGk6bG9naW49YWRtaW4=)` (un bouton « décoder » apparaît à côté de chaque jeton `tok=`).
- **Solution pas à pas :**
  1. Étape 1 : filtrer sur la méthode **DELETE** (ou trier par méthode). Deux IP apparaissent : `192.0.2.88` (un seul `DELETE` sur
     `/cache/tmp`, un nettoyage de maintenance, leurre) et **`203.0.113.46`** (dix suppressions de `/memories/…` en 45 secondes vers
     03:14). Saisir **203.0.113.46** et valider.
  2. Étape 2 : sur une ligne de `203.0.113.46`, cliquer « décoder » (ou coller `b3VibGk6bG9naW49YWRtaW4=` dans le décodeur) :
     le résultat est `oubli:login=admin`. L'identifiant est le mot après `login=`.
  3. Saisir **admin** et valider. Une carte « Clé pour l'anneau 3 : admin » apparaît, puis le bouton « Continuer » mène à l'épreuve 3.
- **Réponses exactes :** étape 1 : **203.0.113.46** (espaces autour ignorés, sinon exacte) ; étape 2 : **admin** (majuscules/minuscules ignorées).
- **Indices (−15 s chacun) :** étape 1 : « Filtre par méthode DELETE. » · « Une seule adresse revient presque partout. Trie par IP. » ·
  « Les suppressions sont toutes autour de 03:14. » Étape 2 : « Le user-agent de l'intrus contient « tok= » suivi d'un texte étrange. » ·
  « Clique sur « décoder » à côté de cette ligne. » · « Le résultat ressemble à oubli:login=… Le mot après le signe = est l'identifiant. »
  Après 3 mauvaises adresses IP, le premier indice de l'étape 1 s'affiche gratuitement.

#### Épreuve 3 — Criminalistique numérique (digital forensics)
- **Ce que voit le joueur :** le journal d'accès (logs) du coffre :

  ```
  DATE       ACTION  UTILISATEUR   ORIGINE   RÉSULTAT
  2046-03-21 ACCES   l-oubli       -         REFUSÉ
  2046-03-21 ACCES   l-oubli       -         REFUSÉ
  2046-03-21 LECTURE guide-echo    -         OK
  2046-03-21 VERROU  voyageur-2046 interieur OK
  2046-03-22 ACCES   l-oubli       -         REFUSÉ
  2026-03-22 VERROU  admin         exterieur ECHEC
  ```
  Question : « Quel utilisateur a verrouillé le coffre depuis l'intérieur, avec succès ? » (titre : « Épreuve 3 sur 3 · Criminalistique
  numérique (forensics) · Qui a fermé le coffre ? »)
- **Solution pas à pas :**
  1. Ignorer les lignes `ACCES` (L'Oubli, refusé à chaque fois) et `LECTURE` (le guide ÉCHO lit seulement un fichier).
  2. Il reste deux lignes `VERROU` : celle d'`admin` (l'intrus, origine extérieure, **ECHEC**) est un leurre.
  3. La ligne `VERROU` avec origine **intérieur** et résultat **OK** a pour utilisateur `voyageur-2046` : le visiteur lui-même a fermé le coffre.
- **Réponse exacte :** **voyageur-2046** (`voyageur` seul est aussi accepté ; majuscules, accents, espaces et tirets ignorés).
- **Indices du jeu (−15 s chacun) :** 1) « Ignore les lignes ACCES et LECTURE : cherche les lignes VERROU. » ; 2) « Il y a deux lignes VERROU : une seule a réussi (OK), depuis l'intérieur. » ; 3) « L'utilisateur de cette ligne est celui qui voyage : voyageur-2046. »

### 4. Ce que le joueur apprend
- Le **chiffre de César** (Rome antique) se casse en quelques secondes : il suffit d'essayer les 25 décalages ; aujourd'hui on utilise **AES** et **RSA**.
- Un **jeton Base64** n'est pas un secret : c'est un simple encodage, lisible par n'importe qui (ici `oubli:login=admin`) ; on ne cache pas un identifiant ou un mot de passe dedans.
- Dans un journal, une **adresse qui répète la même action** en rafale (ici dix `DELETE` en 45 s) trahit un comportement automatisé ; filtrer et trier les logs permet de la repérer.
- Un **journal d'accès (logs)** garde la trace de qui a fait quoi, quand et avec quel résultat : lire des logs, repérer les leurres
  et les tentatives refusées est la base de l'**analyse forensique**.

### 5. Détails techniques
Code : `src/games/VaultPuzzle.tsx` + `src/games/VaultLogs.tsx` (épreuves `vault-1`, `vault-2`, `vault-3`, aussi transmis à ÉCHO pour ses indices),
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
One 10-minute timer for the 3 puzzles (tick "No-timer mode" to turn it off) · −15 s per hint (3 per puzzle; puzzle 2 has 3 for each
of its 2 steps) · −10 s per wrong answer · when time is up: "Try again" (back to puzzle 1). Puzzles 1 and 3: the answer ignores
case, accents, spaces and dashes. At the top: "Operation Mnemosyne", the mission text and the "Vault rings" (0/3 → 1/3 → 2/3 as each puzzle is solved).

#### Puzzle 1 — Cryptography (Caesar cipher) · "The 2046 ticket"
- **What the player sees:** "Puzzle 1 of 3 · Cryptography · The 2046 ticket". A "MUSEUM OF FORGOTTEN FUTURES · 2046" ticket
  ("Found in your pocket · message printed on the back") with the encrypted message `NBY JUMMQILX CM GHYGIMSHY`, the line
  "ADMIT ONE · Shift by the number of years you travelled.", a cipher wheel (movable inner ring, starting at shift 0), ◀ / ▶, the
  current shift and a **live decoding** of the whole message.
- **Step by step:**
  1. Every letter was moved by the same amount in the alphabet: a Caesar cipher.
  2. Hint: the trip went from 2026 to 2046, so **20** years travelled = the shift.
     (Without the hint, try shifts 1 to 25 until the words are readable.)
  3. Turn the wheel to **20** (→ twenty times, or the ▶ button): the live decoding shows `THE PASSWORD IS MNEMOSYNE`.
- **Exact answer:** **MNEMOSYNE** (case and accents ignored; no other answer is accepted).
- **In-game hints (−15 s each):** 1) the ticket uses a shift cipher, the wheel lets you go back; 2) "Your trip went from 2026 to 2046.
  How many years did you travel?"; 3) "Set the wheel to 20: the message becomes readable. The password is its last word."

#### Puzzle 2 — Digital forensics · "The intruder's traces"
- **What the player sees:** "Puzzle 2 of 3 · Digital forensics · The intruder's traces" with two steps listed ("Find the intruder's IP
  address in the log." then "Decode its hidden message to learn its login."). An `archive-access.log` terminal of **31 lines**
  (columns Time, IP, Method, Path, Code, User-agent), with an IP filter, a Method filter (ALL / GET / POST / DELETE), "Reset" and
  sorting by Time / IP / Method (click the header). A "Base64 decoder" note (text area + result). The log contains:
  - **20 normal lines** (visitors and kiosks) between `02:41:00` and `03:57:23`, IPs `192.0.2.14`, `192.0.2.31`, `198.51.100.7`,
    `198.51.100.23`, `192.0.2.88`, `198.51.100.61`, GET methods (a single POST), paths `/exhibits/…`, `/memories/…`, `/health`…
  - **1 maintenance decoy**: `03:48:09  192.0.2.88  DELETE  /cache/tmp  200  MuseumKiosk/3.2 (hall-2)`.
  - **10 intruder lines**, all `DELETE`, code `204`, from `03:14:02` to `03:14:47` (one every 5 s), IP **203.0.113.46**, paths
    `/memories/1987`, `1994`, `1999`, `2003`, `2008`, `2012`, `2019`, `2024`, `2031`, `2037`, user-agent
    `Oubli/1.0 (tok=b3VibGk6bG9naW49YWRtaW4=)` (a "decode" button appears next to every `tok=` token).
- **Step by step:**
  1. Step 1: filter on the **DELETE** method (or sort by method). Two IPs show up: `192.0.2.88` (a single `DELETE` on `/cache/tmp`, a
     maintenance cleanup, the decoy) and **`203.0.113.46`** (ten `/memories/…` deletions in 45 seconds around 03:14). Enter
     **203.0.113.46** and submit.
  2. Step 2: on one of the `203.0.113.46` lines, click "decode" (or paste `b3VibGk6bG9naW49YWRtaW4=` into the decoder): the result is
     `oubli:login=admin`. The login is the word after `login=`.
  3. Enter **admin** and submit. A "Key for ring 3: admin" card appears, then the "Continue" button leads to puzzle 3.
- **Exact answers:** step 1: **203.0.113.46** (surrounding spaces ignored, otherwise exact); step 2: **admin** (case ignored).
- **Hints (−15 s each):** step 1: "Filter by the DELETE method." · "One address shows up almost everywhere. Sort by IP." · "All the
  deletions happen around 03:14." Step 2: "The intruder's user-agent contains "tok=" followed by strange text." · "Click "decode" next to
  that line." · "The result looks like oubli:login=… The word after the = sign is the login." After 3 wrong IP addresses, the first
  step-1 hint is shown for free.

#### Puzzle 3 — Digital forensics
- **What the player sees:** the vault's access log:

  ```
  DATE       ACTION  USER          ORIGIN    RESULT
  2046-03-21 ACCESS  l-oubli       -         DENIED
  2046-03-21 ACCESS  l-oubli       -         DENIED
  2046-03-21 READ    guide-echo    -         OK
  2046-03-21 LOCK    voyageur-2046 inside    OK
  2046-03-22 ACCESS  l-oubli       -         DENIED
  2026-03-22 LOCK    admin         outside   FAILED
  ```
  Question: "Which user successfully locked the vault from the inside?" (title: "Puzzle 3 of 3 · Digital forensics · Who locked the vault?")
- **Step by step:**
  1. Ignore the `ACCESS` lines (L'Oubli, denied every time) and the `READ` line (the guide ECHO just reads a file).
  2. Two `LOCK` lines remain: the one by `admin` (the intruder, from outside, **FAILED**) is a decoy.
  3. The `LOCK` line from the **inside** with result **OK** belongs to `voyageur-2046`: the visitor locked the vault themselves.
- **Exact answer:** **voyageur-2046** (`voyageur` alone is also accepted; case, accents, spaces and dashes ignored).
- **In-game hints (−15 s each):** 1) "Ignore the ACCESS and READ lines: look for the LOCK lines."; 2) "There are two LOCK lines: only one succeeded (OK), from the inside."; 3) "The user on that line is the one who travels: voyageur-2046."

### 4. What the player learns
- The **Caesar cipher** (ancient Rome) is broken in seconds by trying the 25 shifts; today we use **AES** and **RSA**.
- A **Base64 token** is not a secret: it is a plain encoding anyone can read (here `oubli:login=admin`); never hide a login or password in it.
- In a log, an **address repeating the same action in a burst** (here ten `DELETE`s in 45 s) betrays automated behaviour; filtering and sorting the logs is how you spot it.
- An **access log** records who did what, when and with what result: reading logs, spotting decoys and denied attempts
  is the basis of **digital forensics**.

### 5. Technical notes
Code: `src/games/VaultPuzzle.tsx` + `src/games/VaultLogs.tsx` (puzzles `vault-1`, `vault-2`, `vault-3`, also sent to ECHO so its hints match),
`src/components/scenes/VaultPanel.tsx` (the vault) and `src/components/scenes/MapPanel.tsx` (access from the map).
Accessibility: the wheel is a labelled keyboard slider, the timer and results are announced, focus is visible, reduced motion is respected.
