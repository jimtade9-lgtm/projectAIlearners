# EduAI - Plateforme éducative avec IA et abonnements

## Aperçu

EduAI est une application web pour étudiants offrant :
- Réponses aux questions via IA (OpenAI)
- Résumés automatiques de cours
- Explications détaillées + suggestions de vidéos et d'articles
- Comptes utilisateurs avec essai gratuit limité (3 questions)
- Abonnements mensuels via Stripe et PayPal

Stack :
- Backend : Node.js, Express, TypeScript, Mongoose (MongoDB)
- Frontend : React (Vite + TS + TailwindCSS)
- Paiements : Stripe Checkout (récurrent) + PayPal Subscriptions
- IA : OpenAI API

## Démarrage rapide

1. Prérequis
   - Node.js 18+
   - Compte Stripe (clé secrète, price_id, webhook secret)
   - Compte PayPal (client_id, client_secret, plan_id)
   - MongoDB (local Docker ou Atlas)

2. Variables d'environnement
   - Copiez `.env.example` vers `.env` à la racine et renseignez les valeurs.

3. Installation
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

4. Lancer en développement
```bash
# Lancer MongoDB local (optionnel si vous avez Atlas)
docker compose up -d mongo

# Backend (http://localhost:4000)
cd backend
npm run dev

# Frontend (http://localhost:5173)
cd ../frontend
npm run dev
```

5. Webhooks Stripe / PayPal
- Exposez votre backend via un tunnel (ex: `ngrok http 4000`).
- Configurez l'URL de webhook Stripe : `POST {BACKEND_URL}/api/payments/stripe/webhook`.
- Configurez l'URL de webhook PayPal : `POST {BACKEND_URL}/api/payments/paypal/webhook`.

## Environnements

Voir `.env.example` pour toutes les variables (backend et frontend). Les URLs par défaut :
- BACKEND_URL: http://localhost:4000
- FRONTEND_URL: http://localhost:5173

## Fonctionnalités clés

- Authentification par email/mot de passe (hashé) avec JWT
- Essai gratuit limité (3 questions IA)
- Accès IA conditionné à l'abonnement actif
- Stripe : Checkout Session récurrente (product/price à configurer)
- PayPal : Subscriptions (plan_id à configurer)
- Historique paiements et statut d'abonnement stockés en base

## Sécurité
- Mots de passe hashés (bcrypt)
- JWT stocké côté client (localStorage)
- Aucun stockage local des cartes bancaires (Stripe/PayPal uniquement)
- HTTPS requis en production (via proxy/Nginx)

## Scripts

Backend :
- `npm run dev` – démarre le serveur avec rechargement
- `npm run build && npm run start` – build TypeScript et démarre Node

Frontend :
- `npm run dev` – démarre Vite
- `npm run build && npm run preview` – build et prévisualisation

## Structure
```
/eduai
  /backend
    src/
    package.json
    tsconfig.json
  /frontend
    src/
    index.html
    package.json
  .env.example
  docker-compose.yml
```

## Notes
- Pour PayPal Subscriptions, créez votre plan dans le dashboard PayPal et renseignez `PAYPAL_PLAN_ID`.
- Pour Stripe, créez un Product + Price mensuel et renseignez `STRIPE_PRICE_ID`.
- Optionnel : `YOUTUBE_API_KEY` pour des suggestions de vidéos plus pertinentes.