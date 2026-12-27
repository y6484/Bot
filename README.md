# EMPEREUR CRIMSON BOT

Plateforme WhatsApp multi-utilisateurs en cours de construction. Le dépôt contient le site Vercel, ses routes API, et un worker Baileys indépendant.

## Déjà présent dans le dépôt

- Worker Node.js persistant avec isolation des sessions par compte.
- Authentification interne du worker et passerelle Vercel qui vérifie les jetons Supabase Auth.
- Chiffrement AES-256-GCM des identifiants Baileys et des clés Signal, avec permissions de fichiers privées.
- Gestion de connexion, état, QR temporaire et déconnexion.
- QR de jumelage masqué après 60 secondes ; l'utilisateur peut relancer une demande de jumelage.
- Portail web bêta dans `/dashboard.html` : inscription, connexion, affichage de l'état WhatsApp et scan QR.
- Page d'accueil avec accès au portail.
- Menu catégorisé inspiré de la référence de commandes, sans reprendre l'identité d'un autre bot.
- 34 commandes actives, dont les commandes de groupe en lecture seule `!groupinfo`, `!admins` et `!membercount`, plus `!ai` optionnelle si une clé fournisseur privée est configurée.
- Catalogue séparant explicitement les commandes disponibles des fonctions prévues.
- Schéma PostgreSQL/Supabase avec profils, plans, abonnements, instances, préférences et RLS ; attribution automatique du plan gratuit et vérification serveur du plan avant connexion WhatsApp.
- GitHub Actions pour les tests API, les contrôles de syntaxe et les tests worker.

## Démarrage du portail

Le portail utilise Supabase Auth. Configurer dans les variables d'environnement Vercel :

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `BAILEYS_WORKER_URL`
- `PLATFORM_SERVICE_SECRET`

L'URL et la clé publique Supabase anon sont exposées par `GET /api/platform/config`. La clé service et le secret du worker ne sont jamais renvoyés au navigateur.

Le schéma de `database/schema.sql` doit être appliqué au projet Supabase dédié avant d'ouvrir l'inscription. Le projet Supabase repéré précédemment est en pause : aucune modification live n'a été appliquée.

## Routes de session

- `POST /api/platform/session?action=connect`
- `GET /api/platform/session?action=status`
- `POST /api/platform/session?action=disconnect`

Le navigateur transmet uniquement son jeton Supabase. L'identifiant de locataire est dérivé par le serveur de l'utilisateur authentifié ; aucun identifiant fourni par le navigateur n'est accepté.

## Architecture de déploiement

- **Vercel** : site statique et fonctions API.
- **Supabase** : Auth et PostgreSQL.
- **Worker Node.js persistant** : Baileys et stockage local privé durable.

Le worker ne doit pas être exécuté comme fonction serverless Vercel. Il lui faut un processus permanent et un disque privé persistant. Cette version vise une seule instance worker ; le verrouillage distribué et le stockage partagé sont encore à construire avant plusieurs réplicas.

## Tests

- Racine : `npm install && npm test`
- Worker : dans `worker/`, `npm install && npm run check && npm test`

## Ce qui bloque encore l'ouverture publique

1. Activer/configurer le projet Supabase et appliquer le schéma SQL.
2. Définir les secrets Vercel et ceux du worker sur l'hébergeur, sans les publier dans Git.
3. Héberger le worker sur un service Node.js permanent avec disque durable et réseau privé.
4. Effectuer un vrai test de jumelage WhatsApp et de réception/réponse.
5. Compléter les limites de plan, la facturation, les fonctions de groupe avec autorisations d'administrateur, les outils avancés et l'administration.
6. Ajouter un stockage/verrouillage partagé avant toute mise à l'échelle multi-worker.

## Utilisation responsable

Baileys est une bibliothèque non officielle et WhatsApp peut restreindre les comptes qui l'utilisent. Connecter uniquement des comptes autorisés, respecter le consentement et ne pas envoyer de spam ou de messages massifs non sollicités.
