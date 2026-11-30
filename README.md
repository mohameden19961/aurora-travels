# Aurora Travels ✈️

[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/mohameden19961/aurora-travels?utm_source=readme&utm_medium=badge)
![Node.js](https://img.shields.io/badge/Node.js-22.5%2B-3c873a?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003b57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue)

Application web de planification de voyage : un formulaire public collecte les rêves des voyageurs, un espace admin permet de gérer la base et d'écrire aux clients, et une inscription sécurisée par **code OTP envoyé par email (valable 10 minutes)** confirme chaque nouveau compte.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Pile technique](#pile-technique)
- [Architecture](#architecture)
- [Structure du projet](#structure-du-projet)
- [Démarrage rapide](#démarrage-rapide)
- [Variables d'environnement](#variables-denvironnement)
- [Pages](#pages)
- [API](#api)
- [Flux d'inscription + OTP](#flux-dinscription--otp)
- [Base de données](#base-de-données)
- [Sécurité et limites](#sécurité-et-limites)
- [Scripts](#scripts)
- [Pistes d'amélioration](#pistes-damélioration)
- [Licence](#licence)

---

## Fonctionnalités

- **Formulaire de voyage** — nom, email, destination, mois, nombre de voyageurs et description libre. La demande est enregistrée en base et envoyée par email à l'agence.
- **Inscription (signup)** — création d'un compte avec nom, email et mot de passe (hashé avec `scrypt`).
- **Vérification par OTP** — un code à 6 chiffres est généré et envoyé par email ; il **expire au bout de 10 minutes** et est limité à **5 tentatives**. Un code peut être renvoyé à tout moment.
- **Espace admin** — liste des voyageurs, envoi d'un email personnalisé, envoi groupé (BCC), et CRUD complet (ajout / modification / suppression) sur les demandes.
- **Templates d'email soignés** — emails HTML responsives au style « Aurora » (demande de voyage, message admin, code OTP).
- **Base SQLite locale** — aucune dépendance à un serveur de base de données externe.

## Pile technique

| Couche | Technologie |
| --- | --- |
| Runtime | [Node.js](https://nodejs.org/) 22.5+ (testé sur Node 24) |
| Serveur HTTP | [Express 5](https://expressjs.com/) |
| Base de données | [`node:sqlite`](https://nodejs.org/api/sqlite.html) (`DatabaseSync`) |
| Email | [Nodemailer](https://nodemailer.com/) via SMTP Gmail |
| Config | [dotenv](https://github.com/motdotla/dotenv) |
| Frontend | HTML / CSS / JavaScript natifs, polices Google (DM Sans, Plus Jakarta Sans) |

## Architecture

```mermaid
flowchart LR
  U["Voyageur<br/>(navigateur)"] -->|HTML / JS| S["Serveur Express<br/>server.js"]
  A["Admin<br/>(navigateur)"] -->|HTML / JS| S
  S -->|"requêtes préparées"| DB[("SQLite<br/>data/aurora.db")]
  S -->|"Nodemailer / SMTP"| M["Gmail"]
  M -->|"OTP, confirmations"| U
  M -->|"nouvelles demandes"| A
  S -->|"fichiers statiques"| P["public/"]
```

Le serveur Express expose à la fois :
- les **fichiers statiques** du dossier `public/` (à la racine `/`) ;
- les **routes API** sous `/api/...` ;
- l'accès à la base SQLite via le module `db.js` ;
- l'envoi d'emails via un transporteur Nodemailer configuré avec Gmail.

## Structure du projet

```
nodemailer-project/
├─ server.js            # Serveur Express + routes API
├─ db.js                # Schéma SQLite + fonctions d'accès aux données
├─ email-template.js    # Générateurs de templates HTML/text (demande, admin, OTP)
├─ package.json
├─ .env                 # Secrets locaux (ignoré par git)
├─ data/
│  └─ aurora.db         # Base SQLite générée au démarrage (ignorée par git)
└─ public/
   ├─ index.html        # Formulaire de demande de voyage (page publique)
   ├─ app.js            # Logique du formulaire de voyage
   ├─ signup.html       # Inscription + vérification OTP
   ├─ signup.js         # Logique signup / OTP / renvoi de code
   ├─ admin.html        # Tableau de bord admin
   ├─ admin.js          # Logique admin (emails, CRUD)
   └─ styles.css        # Styles partagés (thème Aurora)
```

## Démarrage rapide

### Prérequis

- **Node.js 22.5 ou supérieur** (le module `node:sqlite` est requis ; testé sur Node 24).
- Un compte **Gmail** avec un **mot de passe d'application** activé (validation en deux étapes requise par Google).

### Installation

```bash
git clone https://github.com/mohameden19961/aurora-travels.git
cd aurora-travels
npm install
```

### Configuration

Créez un fichier `.env` à la racine :

```dotenv
GMAIL_USER=votre.adresse@gmail.com
GMAIL_APP_PASSWORD=votre_mot_de_passe_application
# PORT=3000
```

> Générez le mot de passe d'application dans votre compte Google : **Sécurité → Validation en deux étapes → Mots de passe des applications**.

### Lancer

```bash
npm start        # démarrage simple
# ou
npm run dev      # redémarrage automatique à chaque modification (node --watch)
```

L'application est disponible sur [http://localhost:3000](http://localhost:3000).

## Variables d'environnement

| Variable | Obligatoire | Description |
| --- | --- | --- |
| `GMAIL_USER` | ✅ | Adresse Gmail utilisée comme expéditeur et destinataire des demandes de voyage. |
| `GMAIL_APP_PASSWORD` | ✅ | Mot de passe d'application Google associé à `GMAIL_USER`. |
| `PORT` | ❌ | Port du serveur (par défaut `3000`). |

> `.env` est ignoré par git — ne committez jamais vos identifiants.

## Pages

| URL | Description |
| --- | --- |
| `/` | Formulaire public de demande de voyage. |
| `/signup.html` | Inscription puis vérification du code OTP. |
| `/admin.html` | Tableau de bord admin (email, envoi groupé, CRUD). |

## API

Base URL : `http://localhost:3000`

### Public

| Méthode | Route | Corps | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Vérification de disponibilité (`{ ok: true }`). |
| `POST` | `/api/trip-planner` | `{ name, email, destination, month, travelers, idea }` | Enregistre la demande et envoie un email à l'agence. |
| `POST` | `/api/auth/register` | `{ name, email, password }` | Crée (ou réinitialise) un compte en attente et envoie l'OTP. |
| `POST` | `/api/auth/verify-otp` | `{ email, code }` | Vérifie le code à 6 chiffres et active le compte. |
| `POST` | `/api/auth/resend-otp` | `{ email }` | Invalide l'ancien code et en envoie un nouveau. |

### Admin

> ⚠️ Ces routes ne sont **pas authentifiées** actuellement. Ne les exposez pas publiquement (voir [Sécurité](#sécurité-et-limites)).

| Méthode | Route | Corps | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/requests` | — | Liste les demandes (200 max, plus récentes d'abord). |
| `POST` | `/api/admin/requests` | `{ name, email, destination, month, travelers, idea? }` | Crée une demande. |
| `PUT` | `/api/admin/requests/:id` | `{ name, email, destination, month, travelers, idea? }` | Met à jour une demande. |
| `DELETE` | `/api/admin/requests/:id` | — | Supprime une demande. |
| `GET` | `/api/admin/recipients` | — | Liste les emails distincts des voyageurs. |
| `POST` | `/api/admin/send-email` | `{ requestId, subject, message }` | Envoie un email à un voyageur. |
| `POST` | `/api/admin/send-broadcast` | `{ subject, message }` | Envoi groupé en copie cachée (BCC, max 400 destinataires). |

### Exemples

Demande de voyage :

```bash
curl -X POST http://localhost:3000/api/trip-planner \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex","email":"alex@example.com","destination":"Kyoto, Japan","month":"April","travelers":"Two","idea":"Cerisiers en fleurs et temples"}'
```

Inscription :

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex","email":"alex@example.com","password":"motdepasse123"}'
```

Vérification du code reçu par email :

```bash
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"alex@example.com","code":"123456"}'
```

## Flux d'inscription + OTP

```mermaid
sequenceDiagram
  participant U as Voyageur
  participant S as Serveur Express
  participant DB as SQLite
  participant G as Gmail

  U->>S: POST /api/auth/register (nom, email, mot de passe)
  S->>DB: INSERT user (verified = 0) + code OTP hashé
  S->>G: Envoi du code à 6 chiffres
  G-->>U: Email « Votre code de vérification »
  U->>S: POST /api/auth/verify-otp (email, code)
  S->>DB: Vérifie expiration (10 min) + tentatives (< 5)
  alt code valide
    S->>DB: consume OTP + verified = 1
    S-->>U: ✅ Email vérifié
  else code invalide
    S->>DB: attempts + 1
    S-->>U: ❌ Code incorrect (tentatives restantes)
  end
```

Règles appliquées :

- Code **aléatoire à 6 chiffres** (`crypto.randomInt`), **stocké hashé** (SHA-256) — jamais en clair.
- **Expiration : 10 minutes** (`OTP_TTL_MS`).
- **Maximum 5 tentatives** par code ; au-delà, il faut renvoyer un nouveau code.
- Le renvoi d'un code **invalide les anciens codes actifs** de la même adresse.
- Un email déjà vérifié ne peut pas être réinscrit (`409 Conflict`).

## Base de données

Base SQLite créée automatiquement dans `data/aurora.db` au premier démarrage.

**`trip_requests`** — demandes de voyage

| Colonne | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER | Clé primaire auto-incrémentée |
| `name` | TEXT | Requis |
| `email` | TEXT | Requis |
| `destination` | TEXT | Requis |
| `month` | TEXT | Requis |
| `travelers` | TEXT | Requis |
| `idea` | TEXT | Optionnel |
| `created_at` | TEXT | Par défaut `datetime('now')` |

**`admin_emails`** — historique des emails admin

| Colonne | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER | Clé primaire |
| `request_id` | INTEGER | `NULL` pour un envoi groupé |
| `recipient` | TEXT | Email ou libellé du groupe |
| `subject` | TEXT | Objet |
| `message` | TEXT | Contenu |
| `created_at` | TEXT | Par défaut `datetime('now')` |

**`users`** — comptes inscrits

| Colonne | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER | Clé primaire |
| `name` | TEXT | Requis |
| `email` | TEXT | **Unique** |
| `password_hash` | TEXT | `scrypt` (format `salt:hash`) |
| `verified` | INTEGER | `0` = en attente, `1` = vérifié |
| `created_at` | TEXT | Par défaut `datetime('now')` |

**`otp_codes`** — codes de vérification

| Colonne | Type | Notes |
| --- | --- | --- |
| `id` | INTEGER | Clé primaire |
| `email` | TEXT | Indexé avec `consumed` |
| `code_hash` | TEXT | SHA-256 du code |
| `attempts` | INTEGER | Par défaut `0` |
| `consumed` | INTEGER | `0` = actif, `1` = utilisé/invalidé |
| `expires_at` | INTEGER | Timestamp epoch (ms) |
| `created_at` | TEXT | Par défaut `datetime('now')` |

## Sécurité et limites

- ✅ Mots de passe hachés avec `scrypt` + sel aléatoire ; codes OTP hachés (SHA-256) et comparés en temps constant (`crypto.timingSafeEqual`).
- ✅ OTP à durée de vie limitée (10 min) et nombre de tentatives plafonné (5).
- ✅ Secrets lus depuis `.env`, jamais commités (`.env` et `data/` sont dans `.gitignore`).
- ⚠️ **Les routes `/api/admin/*` ne sont pas protégées** : ajoutez une authentification avant tout déploiement public.
- ⚠️ Pas encore de **session / login** : les mots de passe sont stockés pour un futur mécanisme de connexion, mais aucune route de login n'existe.
- ⚠️ Pas de limitation de débit (rate limiting) sur l'envoi d'OTP ni sur les formulaires.
- ⚠️ L'envoi groupé est plafonné à 400 destinataires par requête.

## Scripts

| Commande | Description |
| --- | --- |
| `npm start` | Démarre le serveur (`node server.js`). |
| `npm run dev` | Démarre avec rechargement automatique (`node --watch server.js`). |

## Pistes d'amélioration

- Authentification admin (session ou clé d'API) et protection des routes `/api/admin/*`.
- Endpoint de **connexion** (`POST /api/auth/login`) et gestion de sessions/JWT.
- Limitation de débit et CAPTCHA sur l'inscription et l'envoi d'OTP.
- Tests automatisés (routes API + accès base).
- Export CSV des demandes et pagination côté admin.
- Support d'autres fournisseurs SMTP / emails transactionnels.

## Licence

Distribué sous licence **ISC** — voir `package.json`.
