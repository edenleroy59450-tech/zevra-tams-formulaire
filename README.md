# Formulaire de candidature modérateur

Le projet contient :
- `public/index.html` : formulaire public, sans champ d'âge.
- `public/admin.html` : espace administrateur protégé par mot de passe.
- Les candidatures sont enregistrées dans `data/applications.json`.

## Démarrage en local

1. Installe Node.js (version 18 ou supérieure).
2. Ouvre un terminal dans ce dossier et lance `npm install`.
3. Configure deux variables secrètes :
   - `ADMIN_PASSWORD` : mot de passe fort pour l'administration.
   - `SESSION_SECRET` : une longue chaîne aléatoire.
4. Lance `npm start`.
5. Ouvre `http://localhost:3000` pour le formulaire et `http://localhost:3000/admin.html` pour l'administration.

Exemple (macOS/Linux) :
```bash
ADMIN_PASSWORD='choisis-un-mot-de-passe-long' SESSION_SECRET='une-longue-cle-aleatoire-a-remplacer' npm start
```

Sous Windows PowerShell :
```powershell
$env:ADMIN_PASSWORD="choisis-un-mot-de-passe-long"
$env:SESSION_SECRET="une-longue-cle-aleatoire-a-remplacer"
npm start
```

## Mise en ligne

Il faut héberger l'application sur un service qui exécute Node.js. Configure les deux variables secrètes dans les paramètres de l'hébergeur et active HTTPS. Le disque de l'hébergeur doit être persistant, sinon les candidatures enregistrées dans le fichier JSON risquent d'être perdues lors d'un redéploiement.

Pour une utilisation importante ou plusieurs administrateurs, remplace le stockage JSON et le magasin de sessions mémoire par une base de données et un magasin de sessions persistants. Ne publie jamais le fichier `data/applications.json` ni tes secrets.

Le formulaire ne demande pas l'âge. Ne collecte que les informations nécessaires à l'examen des candidatures et supprime les demandes lorsqu'elles ne sont plus utiles.
