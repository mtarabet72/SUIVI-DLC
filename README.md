# Suivi DLC (PGC)
## Architecture
React + Vite, idb (IndexedDB), html5-qrcode, SheetJS, jsPDF + autotable.
src/main.jsx (écrans), src/utils.js (Excel, PDF, statuts), src/db.js (schéma), public/ (manifest, service worker, icônes).
Base : articles{code,designation} ; dlc_records{id,code,designation,rayon,gondole,element,tablette,dlc,quantite,utilisateur,date} ; parametres{cle,valeur}.

## Déploiement (GitHub Codespaces)
1. Créer un dépôt, ouvrir un Codespace, glisser suivi-dlc.zip dans l'explorateur.
2. git checkout -b feat/suivi-dlc
3. unzip suivi-dlc.zip && rm suivi-dlc.zip
4. npm install && npm run build   (npm run dev pour tester)
5. git add . && git commit -m "PWA suivi DLC" && git push -u origin feat/suivi-dlc
6. Sur GitHub : Pull Request, Merge, supprimer la branche, puis le Codespace.
7. Hébergement HTTPS (obligatoire pour la caméra) : importer le dépôt dans Vercel ou Netlify (build : npm run build, dossier : dist).
À chaque nouvelle version, changer 'dlc-v1' dans public/service-worker.js.

## Guide rayon
1. Paramètres : saisir votre nom et le n° de tablette.
2. Saisie DLC : scanner, vérifier la désignation, saisir rayon, gondole, élément et DLC.
3. « Enregistrer et scanner le suivant » garde l'emplacement.
4. Plan Gondoles : traiter d'abord le noir (retrait) puis le rouge. Toucher un article pour le détail ou le supprimer.
5. Export en fin de tournée : les données restent uniquement sur la tablette.
Installation : menu du navigateur, « Ajouter à l'écran d'accueil ». Ouvrir une première fois avec connexion.
