# EMPEREUR CRIMSON — Baileys Worker

Worker WhatsApp multi-utilisateurs exécuté comme processus Node.js permanent, séparé du site et des fonctions API Vercel.

## Fonctions présentes

- Une session Baileys isolée par utilisateur.
- Stockage des identifiants et clés Signal chiffré AES-256-GCM.
- Répertoires privés en mode `0700`, fichiers en mode `0600`.
- Routes internes protégées pour connecter, consulter l'état et déconnecter.
- QR retourné uniquement par la passerelle authentifiée et masqué après 60 secondes.
- Reconnexion après perte temporaire et nettoyage des identifiants après déconnexion WhatsApp.
- 34 commandes actives, menu par catégorie, recherche et commandes de groupe en lecture seule (`!groupinfo`, `!admins`, `!membercount`).
- Commande IA optionnelle avec fournisseur compatible OpenAI.
- Anti-doublon des messages, cooldowns par expéditeur et limites de débit par compte.
- Tests automatisés pour les fonctions du worker.

## Lancer en local

```sh
npm install
cp .env.example .env
npm run check
npm test
npm start
```

Variables obligatoires :
- `PLATFORM_SERVICE_SECRET` : secret aléatoire privé d'au moins 32 caractères.
- `SESSION_ENCRYPTION_KEY` : clé base64 correspondant à exactement 32 octets.

Variables facultatives :
- `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`.

Ne jamais envoyer ces secrets dans une conversation ni les committer dans Git.

## Routes internes

Toutes les routes de session exigent `x-platform-secret` et `x-tenant-id`. Le navigateur ne doit jamais contacter le worker directement.

- `GET /health`
- `POST /v1/session/connect`
- `GET /v1/session/status`
- `POST /v1/session/disconnect`

Limites actuelles : 6 connexions/déconnexions et 60 lectures d'état par minute et par compte.

## Hébergement

Utiliser un hébergeur Node.js persistant avec disque privé durable. Ne pas déployer ce worker comme fonction serverless Vercel. Garder le service derrière un réseau privé ou un pare-feu.

Cette version est conçue pour un seul worker. Avant plusieurs réplicas, ajouter un verrou distribué, un stockage partagé durable et des limites de débit partagées. Sauvegarder la clé de chiffrement hors du serveur ; sa perte rend les sessions existantes illisibles.

## Limites de validation

Les tests automatisés ne remplacent pas un jumelage réel. Aucun test de connexion WhatsApp en production ni test de bout en bout n'a encore été réalisé. Les fonctions de groupe doivent être ajoutées avec vérification des rôles et des permissions avant d'activer les actions de modération.
