# MehdiSynth - Apprentissage Accéléré par l'IA

MehdiSynth est une application moderne conçue pour aider les étudiants à transformer leurs cours en résumés structurés et en QCM intelligents.

## 🚀 Commencer

Suivez ces étapes pour lancer l'application localement.

### Prérequis

- **Node.js** (version 18 ou supérieure recommandée)
- **NPM** ou **Yarn**

### Installation

1.  **Clonez le projet** (ou ouvrez le dossier du projet).
2.  **Installez les dépendances** :
    ```bash
    npm install
    ```

### Lancement

Pour lancer le serveur de développement :
```bash
npm run dev
```

Une fois lancé, l'application est accessible à l'adresse : [http://localhost:5173/](http://localhost:5173/)

## 🛠️ Fonctionnalités

- **Optimisation de la performance** : Chargement paresseux (Lazy Loading) des pages.
- **Résilience** : Gestionnaire d'erreurs global (Error Boundary).
- **Design Premium** : Thème "Cosmic Violet" avec glassmorphisme et animations fluides.

## 📜 Scripts disponibles

- `npm run dev` : Lance le serveur de développement Vite.
- `npm run build` : Compile l'application pour la production.
- `npm run lint` : Vérifie la qualité du code avec ESLint.
- `npm run preview` : Prévisualise la version de production localement.

## 🌐 Mise en ligne (100% gratuit)

Ce projet est un **frontend Vite** qui appelle une API sur `/api/ai/*`. En local, l’API était servie par Node (`server/groqProxy.js`) sur `http://localhost:8787`.

Pour l’héberger gratuitement sur Internet, la solution la plus simple est **Cloudflare Pages** + **Pages Functions** :

1. Mettez le projet sur GitHub.
2. Cloudflare → **Pages** → *Create a project* → connectez le repo.
3. Build settings :
   - Build command : `npm run build`
   - Output directory : `dist`
4. Ajoutez les variables d’environnement (Cloudflare → Pages → Settings → Environment variables) :
   - `GROQ_API_KEY` (obligatoire pour l'IA)
   - (optionnel) `GROQ_SUMMARY_MODELS`, `GROQ_QUIZ_MODELS`
   - (optionnel) `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
5. Déployez → vous obtenez une URL publique `*.pages.dev`.

