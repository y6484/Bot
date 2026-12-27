# EMPEREUR CRIMSON BOT

Plateforme WhatsApp en construction. Le dépôt conserve le webhook Meta historique à la racine et introduit un **worker Baileys multi-utilisateurs** dans `worker/`.

## État du projet

- [x] Worker Node.js persistant avec sessions Baileys séparées par utilisateur.
- [x] API interne protégée pour connecter, consulter et déconnecter une session.
- [x] Menu catégorisé inspiré de la référence fournie : catégories, sous-menus `!menu anime` / `!menu ai` et recherche `!findcmd`.
- [x] Commande IA optionnelle `!ai` via un fournisseur compatible OpenAI, activable avec une clé privée côté serveur.
- [x] Catalogue de commandes avec distinction visible entre fonctions actives et fonctions prévues.
- [x] Commandes actives : menu/aide, ping/info, recherche de commandes, calcul, outils de texte (retourner, majuscules/minuscules, compter les mots), encodage Base64/binaire, nombre aléatoire, mini-dictionnaire, emoji, pierre-feuille-ciseaux, devinette, quiz, blagues, conseils, faits et mini-jeux.
- [x] API Vercel de passerelle : vérifie un jeton Supabase Auth et dérive l'identifiant du compte côté serveur.
- [x] Brouillon PostgreSQL avec profils, plans, abonnements, connexions, préférences et RLS.
- [x] Workflow GitHub Actions pour tester l'API et le worker.
- [x] Limitation du débit des routes internes par utilisateur et tests HTTP correspondants.
- [x] Correction de la fonction SQL de création automatique des profils.
- [x] Tests de régression du schéma SQL et exécution dans GitHub Actions.
- [ ] Projet Supabase dédié actif et schéma appliqué.
- [x] Chiffrement AES-256-GCM des fichiers de session Baileys et permissions privées du stockage local.\n- [ ] Stockage partagé durable et verrouillage multi-worker.
- [ ] Portail web d'inscription, connexion, scan QR et tableau de bord.
- [ ] Plans réels, facturation, commandes avancées, outils de groupe et administration.

## Architecture

- **Vercel** héberge le site et les fonctions API.
- **Supabase Auth/PostgreSQL** gère les comptes et les métadonnées.
- **Baileys Worker** tourne comme processus Node.js permanent avec stockage privé persistant.
- Le navigateur ne contacte jamais directement le worker. Il appelle la fonction API Vercel qui valide l'identité Supabase puis transmet un identifiant utilisateur vérifié.

## API de session Vercel

Fichier : `api/platform/session.js`

- `POST /api/platform/session?action=connect`
- `GET /api/platform/session?action=status`
- `POST /api/platform/session?action=disconnect`

Le client doit envoyer `Authorization: Bearer <access_token_supabase>`. L'identifiant de locataire est dérivé de l'utilisateur authentifié ; aucun identifiant utilisateur envoyé par le navigateur n'est accepté.

Variables serveur requises : `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `BAILEYS_WORKER_URL`, `PLATFORM_SERVICE_SECRET`. Voir [.env.example](.env.example). Ne jamais ajouter de vraies clés dans Git ni utiliser un préfixe public pour les secrets.

## Base de données

`database/schema.sql` est une migration de départ Supabase/PostgreSQL. Elle crée le profil automatiquement à l'inscription et active la sécurité RLS. Elle n'a pas encore été appliquée : le projet Supabase nommé `empereur-chat` est actuellement en pause.

Les sessions Baileys ne doivent jamais être stockées dans les tables SQL ni dans un bucket accessible au navigateur. Le stockage actuel du worker n'est pas chiffré : ne pas ouvrir les inscriptions publiques avant le chiffrement et les contrôles de production. Les limites de débit sont actuellement en mémoire et ne remplacent pas une protection réseau, un WAF ou un stockage partagé multi-réplicas.

## Développement

- API plateforme : `npm install && npm test`
- Worker : voir [worker/README.md](worker/README.md), puis `npm install`, `npm run check`, `npm test`.

Le worker doit être hébergé sur un service Node.js persistant avec disque privé durable, pas sur une fonction serverless Vercel. Les routes de session sont limitées à 6 connexions/déconnexions et 60 lectures d'état par minute et par compte.

## Utilisation responsable

Baileys est une bibliothèque non officielle. Utiliser uniquement des comptes autorisés, respecter le consentement des destinataires et éviter le spam ou les envois massifs non sollicités. WhatsApp peut restreindre les comptes utilisant des clients non officiels.
