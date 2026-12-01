<div align="center">

# BREACH//LAB 💀

**Un lab de cybersécurité 100 % navigateur. Compromets l'infrastructure, un serveur à la fois.**

![License](https://img.shields.io/badge/license-MIT-00ff9c?style=flat-square)
![Static](https://img.shields.io/badge/100%25-statique-27e1ff?style=flat-square)
![Défis](https://img.shields.io/badge/défis-11-ff2e63?style=flat-square)
![PRs](https://img.shields.io/badge/PRs-bienvenues-ffd23f?style=flat-square)

[**▶ Jouer en ligne**](https://TON-PSEUDO.github.io/breach-lab/)

</div>

---

Injection SQL, XSS, IDOR, path traversal, JWT forgé, command injection, nmap, logs d'intrusion…
Chaque défi est une vraie faille, **simulée dans ton navigateur**. Trouve le flag `BREACH{...}`, gagne de l'XP, fais passer les nœuds de la carte réseau au rouge et monte du rang **SCRIPT KIDDIE** jusqu'à **ROOT**.

## Ce qu'il y a dedans

| # | Défi | Catégorie | Difficulté | XP |
|---|------|-----------|-----------|----|
| 1 | Premiers pas (fichiers cachés) | Linux | ▰▱▱▱ | 50 |
| 2 | Le site qui parlait trop (robots.txt, backups) | Web | ▰▱▱▱ | 100 |
| 3 | Poupées russes (ROT13 + Base64) | Crypto | ▰▱▱▱ | 100 |
| 4 | Porte dérobée SQL (injection SQL) | Web | ▰▰▱▱ | 150 |
| 5 | Les factures des autres (IDOR) | Web | ▰▰▱▱ | 150 |
| 6 | Qui a forcé la porte ? (analyse de logs) | Forensic | ▰▰▱▱ | 150 |
| 7 | Le port fantôme (nmap, netcat) | Réseau | ▰▰▱▱ | 150 |
| 8 | Voler le cookie (XSS) | Web | ▰▰▰▱ | 200 |
| 9 | Remonter l'arborescence (path traversal + WAF bypass) | Web | ▰▰▰▱ | 200 |
| 10 | Token en carton (JWT `alg:none`) | Web | ▰▰▰▰ | 300 |
| 11 | Ping de la mort (command injection + sudo) | Linux | ▰▰▰▰ | 300 |

Il y a aussi un **flag bonus** caché pour les curieux (indice : ouvre la console du navigateur).

## Fonctionnalités

- Carte réseau animée (radar, paquets, ondes de choc quand un serveur tombe)
- Pluie de code, glitch, scanlines, confettis, sons WebAudio (désactivables)
- Rangs, XP, indices payants, progression sauvegardée dans `localStorage`
- Vrais mini-simulateurs : terminal, navigateur, shell virtuel, évaluateur SQL
- Carte de score partageable (image PNG, X, LinkedIn)
- Lien direct vers un défi : `https://…/#sqli`
- Respecte `prefers-reduced-motion`, fonctionne sur mobile
- **Zéro dépendance, zéro build, zéro backend**

## Déployer sur GitHub Pages (2 minutes)

1. Crée un dépôt GitHub (par exemple `breach-lab`) et envoie-y le contenu de ce dossier :
   ```bash
   git init
   git add .
   git commit -m "BREACH//LAB"
   git branch -M main
   git remote add origin https://github.com/TON-PSEUDO/breach-lab.git
   git push -u origin main
   ```
2. Sur GitHub : **Settings → Pages → Build and deployment → Source : Deploy from a branch → `main` / `/ (root)`**.
3. Au bout d'une minute, le site est en ligne sur `https://TON-PSEUDO.github.io/breach-lab/`.
4. Remplace `TON-PSEUDO` dans `index.html` (balises `og:` pour l'aperçu sur les réseaux) et dans ce README :
   ```bash
   sed -i 's/TON-PSEUDO/ton-vrai-pseudo/g' index.html README.md
   ```
   (sur macOS : `sed -i '' …`). Les liens GitHub dans le site se calculent tout seuls.

## Tester en local

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Donner de la visibilité au projet

- Ajoute les **topics** du dépôt : `ctf`, `cybersecurity`, `hacking`, `pentest`, `infosec`, `owasp`, `educational`, `github-pages`
- Mets une capture ou un GIF de la carte réseau en haut de ce README
- Épingle le dépôt sur ton profil et active **Discussions** pour que la communauté propose des défis
- Partage ta carte de score depuis le site (bouton « Partager »)
- Poste sur r/netsec, r/hacking, Hacker News (« Show HN »), Dev.to, LinkedIn

## Contribuer

Les PR sont les bienvenues, surtout les nouveaux défis ! Tout est expliqué dans [CONTRIBUTING.md](CONTRIBUTING.md). Pour proposer une idée sans coder : ouvre une issue « Proposer un défi ».

## ⚖ Éthique

Tout est simulé dans le navigateur : aucun système réel n'est attaqué. N'utilise jamais ces techniques sur des systèmes qui ne t'appartiennent pas ou sans autorisation écrite.

## Licence

MIT. Fais-en ce que tu veux, et si tu le forkes pour ta communauté, un petit lien retour fait toujours plaisir.
