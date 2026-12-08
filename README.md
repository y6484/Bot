# EMPEREUR CRIMSON BOT

Bot WhatsApp basé sur **WhatsApp Cloud API officielle de Meta**. Il répond aux messages entrants avec quelques commandes de base.

## Commandes
- `!menu` / `!help` : afficher le menu
- `!ping` : vérifier la réponse du bot
- `!info` : informations sur le bot
- Salutations : réponse automatique

## Déploiement sur Vercel
1. Importer le dépôt GitHub `y6484/Bot` dans Vercel.
2. Ajouter les variables d'environnement ci-dessous.
3. Déployer le projet.
4. Dans Meta for Developers > WhatsApp > Configuration, renseigner l'URL de webhook : `https://TON-DOMAINE/api/webhook`.
5. Utiliser le même jeton de vérification et s'abonner au champ `messages`.

## Variables d'environnement
- `WHATSAPP_VERIFY_TOKEN` : chaîne secrète choisie par toi, utilisée pour vérifier le webhook.
- `META_APP_SECRET` : App Secret de ton application Meta (signature des requêtes).
- `WHATSAPP_ACCESS_TOKEN` : jeton d'accès WhatsApp Cloud API.
- `WHATSAPP_PHONE_NUMBER_ID` : identifiant du numéro WhatsApp Business fourni par Meta.
- `GRAPH_API_VERSION` : facultatif, par défaut `v22.0`.

**Ne publie jamais ces valeurs dans GitHub et ne les envoie pas dans le chat.** Mets-les uniquement dans les variables d'environnement Vercel.

## Important
- GitHub héberge le code source, pas le bot actif.
- Vercel exécute le webhook à la demande ; ce modèle convient aux messages entrants et ne nécessite pas un processus qui tourne en permanence.
- La connexion passe par le compte WhatsApp Business et les autorisations officielles Meta. Ce projet ne récupère pas de codes de connexion personnels et ne lie pas le compte WhatsApp d'une autre personne.
- Le bot ne pourra envoyer des réponses qu'après configuration des identifiants Meta et du webhook.
