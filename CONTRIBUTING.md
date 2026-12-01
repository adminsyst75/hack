# Contribuer à BREACH//LAB

Merci ! Ajouter un défi prend 10 minutes, il suffit de savoir un peu de JavaScript.

## Règles du jeu
- **Tout est simulé.** Aucun défi ne doit exécuter le code du joueur (`eval`, `new Function`, `innerHTML` avec une entrée non échappée…) ni contacter un serveur externe. Utilise `Sim.esc()` pour tout ce qui vient du joueur.
- **Pas de contenu offensif réel** : pas de vrais payloads de malware, pas de vraies cibles, pas de données personnelles.
- Reste **100 % statique** : pas de build, pas de dépendances, pas de backend.

## Ajouter un défi
1. Génère le hash de ton flag :
   ```bash
   node tools/flag.js "BREACH{mon_super_flag}"
   ```
   Tu obtiens un `sha256` (pour `hash:`) et un `base64` (pour `Sim.dec('...')` si la simulation doit afficher le flag).
2. Copie un bloc existant dans `assets/challenges.js` et adapte : `id`, `n` (label sur la carte, 5 lettres max), `title`, `cat`, `diff` (1-4), `xp`, `story`, `hints` (3 indices progressifs), `hash`, `build(root)`.
3. Dans `build(root)`, utilise les briques de `assets/sim.js` :
   - `Sim.Terminal` : un terminal avec ton propre `handler(ligne)`
   - `Sim.MiniBrowser` : un mini navigateur avec des `routes(path)`
   - `Sim.shell` + `Sim.vfsResolve/vfsGet` : un faux système de fichiers
   - `Sim.sqlMatch` : un mini évaluateur SQL pour les injections
4. Mets à jour les compteurs : `data-count` dans `index.html` (nombre de défis, XP total), les seuils de rangs dans `assets/app.js` (`RANKS`) et `FLAGS 0/11` dans le HUD.
5. Teste en local : `python3 -m http.server` puis ouvre http://localhost:8000
6. Ouvre une Pull Request.

## Idées de défis
SSRF, CSRF, XXE, désérialisation, race condition, stéganographie, RSA faible, mauvaise gestion de session, énumération de sous-domaines, Docker mal configuré, secrets dans un dépôt Git…

## Le flag est visible dans le code ?
Oui, c'est assumé : le site est statique, tout tourne dans le navigateur. Les hash empêchent juste de lire les flags en un coup d'œil. L'objectif est de s'amuser et d'apprendre, pas de protéger un coffre-fort.
