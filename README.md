# Espace Événement

Application de gestion d'un espace événement : événements, liste des invités et produits.
Interface web responsive (ordinateur et mobile), API FastAPI, TypeScript, Firebase Auth en option.

## Fonctionnalités

- Connexion par adresse email et mot de passe. Il n'y a pas d'inscription dans l'application :
  les comptes se créent dans la console Firebase (voir la section Firebase).
- Créer, modifier et supprimer des événements.
- Pour chaque événement : un tableau d'invités (nom, prénom, email, téléphone, société, fonction).
  Tous les champs sont facultatifs.
- Deux cases à cocher de statut : **Présent** et **Absent**.
- Ajouter, modifier et supprimer un invité.
- Importer les réponses de la première feuille d'un classeur `.xlsx` (10 Mo maximum,
  2 000 lignes maximum) ; les valeurs et colonnes d'origine restent consultables dans la fiche
  de chaque invité importé.
- Barre de recherche par nom, prénom, société ou fonction.
- Sous la liste des invités : un tableau de produits (nom, quantité, société), avec ajout,
  modification, suppression et recherche.
- Suivre l'état des produits avec une case à cocher : **En cours** ou **Livrée**.
- Chaque utilisateur ne voit que ses propres événements.

## Architecture

```
espaceEvent/
├── backend/                        API FastAPI
│   ├── app/
│   │   ├── main.py                 création de l'app, CORS, démarrage
│   │   ├── core/                   config, sécurité (hash + jetons), Firebase
│   │   ├── db/                     moteur, session, données de démonstration
│   │   ├── models/                 tables SQLAlchemy (user, event, guest, import Excel, product)
│   │   ├── schemas/                schémas Pydantic (entrée / sortie)
│   │   ├── services/               règles métier
│   │   └── api/
│   │       ├── deps.py             dépendance "utilisateur courant"
│   │       └── v1/routes/          auth, events, guests, products
│   ├── requirements.txt
│   └── .env.example
└── web/                            interface React + TypeScript (Vite)
    └── src/
        ├── pages/                  LoginPage, EventsPage, EventDetailPage
        ├── components/
        │   ├── layout/             coque de l'application
        │   ├── ui/                 Button, Field, Modal, Toast, StatusSelector…
        │   ├── events/             carte et formulaire d'événement
        │   ├── guests/             tableau, formulaire et gestion des invités
        │   └── products/           tableau, formulaire et gestion des produits
        ├── context/                AuthContext (Firebase ou local)
        ├── lib/                    client API, Firebase, formatage
        ├── hooks/                  useDebouncedValue
        └── types/                  types partagés
```

Le flux de données est en couches : `pages → composants → lib/api → API FastAPI → services → modèles`.
Le jeton d'authentification est ajouté automatiquement à chaque requête par `lib/api.ts`.

## Démarrage

### 1. API (port 8000)

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env          # facultatif, des valeurs par défaut existent
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Le fichier `backend/.env` est lu automatiquement au démarrage. Sans ce fichier, les valeurs
par défaut s'appliquent.

Documentation interactive : http://127.0.0.1:8000/docs

### 2. Interface (port 5173)

```bash
cd web
npm install
npm run dev
```

Ouvrir http://127.0.0.1:5173

### Compte de démonstration (mode local uniquement)

```
email : demo@espace.tn
mot de passe : demo1234
```

La base SQLite `backend/app.db` est créée au premier démarrage avec un événement d'exemple.
Ce compte sert au développement. En mode Firebase, la connexion utilise les comptes Firebase.

## Firebase

Par défaut, la connexion utilise l'API (mot de passe salé avec PBKDF2, jeton signé HMAC).

Pour utiliser Firebase Auth :

1. Créer un projet Firebase et activer la méthode **Email/Password**.
2. Dans `web/.env.local`, renseigner les six variables `VITE_FIREBASE_*` (voir `web/.env.example`).
3. Dans `backend/.env`, renseigner `FIREBASE_CREDENTIALS=./firebase-service-account.json`
   (fichier de compte de service Firebase).
4. Redémarrer les deux serveurs. L'interface bascule seule sur Firebase.

Les deux côtés sont nécessaires : le front doit avoir les six variables `VITE_FIREBASE_*`,
et l'API doit avoir le fichier de compte de service. Vérifiez ensuite
http://127.0.0.1:8000/health : la réponse doit contenir `"firebase_auth": true`.

Côté Firebase : dans **Authentication → Users → Add user**, créez l'email et le mot de passe
administrateur. L'application ne propose pas de formulaire d'inscription.

L'API vérifie le jeton Firebase et crée le compte local correspondant au premier appel.

## Déploiement sur Vercel

Tout tient sur Vercel, avec deux projets qui utilisent le même dépôt : un pour l'API,
un pour l'interface. L'API est une fonction Vercel : elle ne s'endort pas, mais elle a
besoin d'une base PostgreSQL externe. SQLite ne garde pas les données sur Vercel.

### 1. Base PostgreSQL (Neon, gratuit)

Créez une base sur neon.tech et copiez son adresse de connexion. Elle ressemble à
`postgresql://utilisateur:mot_de_passe@host/base?sslmode=require`.

### 2. Projet API

1. Sur Vercel : **Add New → Project**, choisissez le dépôt.
2. **Root Directory** : `backend`. Vercel détecte FastAPI grâce à `backend/index.py`.
   Ne changez pas la commande de build ni le dossier de sortie.
3. Ajoutez ces variables d'environnement :
   - `DATABASE_URL` : l'adresse PostgreSQL de Neon ;
   - `SECRET_KEY` : une longue valeur aléatoire ;
   - `CORS_ORIGINS` : `https://votre-site.vercel.app` ;
   - `FIREBASE_CREDENTIALS` : le contenu complet du fichier de compte de service,
     sur une seule ligne ;
   - `SEED_DEMO` : `false` pour ne pas créer le compte de démonstration.
4. Déployez, puis ouvrez `https://votre-api.vercel.app/health`. La réponse doit
   contenir `"firebase_auth": true`.

### 3. Projet interface

1. Sur Vercel : **Add New → Project**, choisissez le même dépôt.
2. **Root Directory** : `web`. Vercel détecte Vite. Sortie : `dist`.
3. Ajoutez les six variables `VITE_FIREBASE_*`, puis
   `VITE_API_URL=https://votre-api.vercel.app/api/v1`.
4. Déployez. Le fichier `web/vercel.json` garde les routes de l'application.

Si l'adresse du site change, mettez `CORS_ORIGINS` à jour et redéployez l'API.

## Principaux points d'entrée de l'API

| Méthode | Chemin | Description |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | obtenir un jeton |
| GET | `/api/v1/auth/me` | profil connecté |
| GET/POST | `/api/v1/events` | lister / créer un événement |
| GET/PATCH/DELETE | `/api/v1/events/{id}` | lire / modifier / supprimer |
| GET/POST | `/api/v1/events/{id}/guests?q=` | lister (avec recherche) / créer |
| POST | `/api/v1/events/{id}/guests/import` | importer des réponses Excel |
| PATCH/DELETE | `/api/v1/guests/{id}` | modifier / supprimer un invité |
| GET/POST | `/api/v1/events/{id}/products?q=` | lister / créer un produit |
| PATCH/DELETE | `/api/v1/products/{id}` | modifier / supprimer un produit |

## Notes

- Base de données : SQLite par défaut. `DATABASE_URL` accepte PostgreSQL.
- Pour un déploiement : changer `SECRET_KEY`, utiliser PostgreSQL et servir `web/dist`.
