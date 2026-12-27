# EMPEREUR CRIMSON BOT

Plateforme WhatsApp en construction. Le dépôt conserve le webhook Meta historique à la racine et introduit un **worker Baileys multi-utilisateurs** dans `worker/`.

## État du projet

- [x] Dépôt principal : `y6484/Bot`.
- [x] Worker Node.js persistant avec sessions Baileys séparées par utilisateur.
- [x] API interne protégée pour connecter, consulter et déconnecter une session.
- [x] Commandes initiales : `!menu`, `!help`, `!ping`, `!info`.
- [x] Tests de commandes et workflow GitHub Actions.
- [x] Brouillon du schéma PostgreSQL multi-utilisateurs avec RLS : [database/schema.sql](database/schema.sql).
- [ ] Authentification publique intégrée au portail.
- [ ] Stockage chiffré des identifiants Baileys et gestion multi-worker.
- [ ] Interface web de scan QR et tableau de bord.
- [ ] Plans, facturation, commandes avancées, outils de groupe et administration.

## Worker Baileys

Le worker est un service Node.js persistant. Il ne doit pas être exécuté comme une fonction serverless Vercel, car les connexions WhatsApp et les sessions ont besoin d'un processus durable et d'un disque persistant.

Consulte [worker/README.md](worker/README.md) pour l'installation, les variables d'environnement et les routes internes.

## Base de données

`database/schema.sql` est un schéma de départ prévu pour Supabase/PostgreSQL. Il contient les profils, les plans, les abonnements, les connexions WhatsApp (métadonnées uniquement), les préférences et le journal d'utilisation avec RLS.

Le projet Supabase nommé `empereur-chat` est actuellement en pause. Le schéma n'a pas été appliqué à une base de données.

## Sécurité

- Ne jamais publier les secrets ni les fichiers de session dans Git.
- Le navigateur ne doit jamais appeler directement l'API interne du worker.
- Le backend devra authentifier chaque compte et déterminer lui-même son identifiant utilisateur.
- La première version utilise le stockage multi-fichiers Baileys non chiffré : ne pas ouvrir les inscriptions publiques avant d'avoir mis en place un stockage chiffré et des contrôles de production.
- Utiliser le bot de manière responsable, sans spam ni envois non sollicités.

## Ancien webhook Meta

Le fichier `api/webhook.js` et ses variables `WHATSAPP_*` restent présents à la racine pour ne pas supprimer l'ancien travail. Ils ne constituent pas le nouveau moteur Baileys.
