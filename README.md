# Regional-Language Municipal Grievance Classifier

**Multilingual complaint intake, ML-based classification and department routing for municipal grievances in English, Hindi and Hinglish.**

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-frontend-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-TF--IDF%20%2B%20Logistic%20Regression-F7931E?logo=scikitlearn&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-database-003B57?logo=sqlite&logoColor=white)
![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?logo=leaflet&logoColor=white)

A web application in which citizens submit civic complaints, a machine-learning model assigns each complaint to one of eight municipal categories, rule-based logic sets its priority and routes it to a department, and administrators and department staff manage it through role-specific dashboards. The user interface is branded **NagarSetu**.

> This is a college mini project. It is a working prototype, not a production municipal system. See [Limitations](#17-limitations) before relying on any result.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Key Features](#2-key-features)
3. [System Architecture](#3-system-architecture)
4. [Technology Stack](#4-technology-stack)
   - [Frontend Architecture and Implementation](#4-1-frontend-architecture-and-implementation)
5. [Project Structure](#5-project-structure)
6. [Machine Learning Methodology](#6-machine-learning-methodology)
7. [Installation and Setup (Windows)](#7-installation-and-setup-windows)
8. [Environment Variables](#8-environment-variables)
9. [Running the Application](#9-running-the-application)
10. [Application Workflow](#10-application-workflow)
11. [User Roles](#11-user-roles)
12. [API Documentation](#12-api-documentation)
13. [Screenshots](#13-screenshots)
14. [Model Evaluation](#14-model-evaluation)
15. [Future Enhancements](#15-future-enhancements)
16. [Testing](#16-testing)
17. [Limitations](#17-limitations)
18. [Contributors](#18-contributors)
19. [Academic Project Information](#19-academic-project-information)
20. [License](#20-license)

---

## 1. Overview

### The problem

Citizens report problems such as uncollected garbage, potholes, water shortages and overflowing drains through portals and apps. These complaints arrive as free text, frequently in Hindi or in Romanized Hindi ("Hinglish"), and are usually read and forwarded to a department by staff. Manual first-level sorting is slow and inconsistent, and urgent complaints can be buried among routine ones.

### Why multilingual handling matters

A classifier trained only on formal English text may misread complaints written in Hindi (Devanagari script) or in Hinglish. Supporting all three forms lets citizens describe a problem in the language they actually use.

### What this system does

1. A citizen registers and logs in with a one-time password (OTP), then submits a complaint with text, a language choice and a map location.
2. The backend runs the complaint text through a machine-learning classifier that predicts one of eight categories and returns a model score.
3. Rule-based logic assigns a **High** or **Normal** priority and maps the category to a department.
4. If the model score is below a threshold, the complaint is flagged for **manual review** by an administrator instead of being routed automatically.
5. Department staff update the complaint status; the citizen can follow the status in their account.

### Role of machine learning

Machine learning is used for one task only: predicting the complaint **category** from its text. Priority, department mapping, the manual-review decision and all status handling are deterministic rules or workflow logic. The system classifies and routes complaints; it does not resolve them.

---

## 2. Key Features

Only features present in the repository are listed.

### Citizen Features
- Registration with either an email address or an Indian mobile number.
- OTP-based login (see the [limitation](#17-limitations) on OTP delivery).
- Complaint submission with description, language (English, Hindi or Hinglish), address and map-selected coordinates.
- "My complaints" view with complaint details and a status timeline derived from the current status.
- Citizen responses deliberately omit internal ML fields (category, score, priority, department, review flag).

### Machine Learning Features
- TF-IDF features (word 1-2 grams plus character 2-5 grams) with a Logistic Regression classifier.
- Eight complaint categories; works on English, Hindi (Devanagari) and Hinglish text.
- Shared text preprocessing for training and inference, including URL, mention and phone/email masking.
- Model score and a manual-review flag (provisional threshold of 0.40).
- Rule-based High/Normal priority using English, Hindi and Hinglish phrase lists.
- Category-specific hazard phrases that override department routing (for example, exposed live wires).

### Admin Features
- Dashboard statistics and analytics endpoints (category, language, priority, status and department distributions).
- Filterable complaint list (search, complaint ID, category, language, priority, status, date range).
- Manual-review queue and manual classification, which assigns the matching department.
- Staff account management: create admin or department accounts, activate and deactivate them.

### Department Features
- Department dashboard statistics.
- Access limited to complaints assigned to the user's own department (manual-review complaints are excluded until an admin classifies them).
- Status updates: Assigned, In Progress, Resolved, Rejected. Resolution and rejection require remarks.
- Per-complaint status history.

### Location-Based Features
- Leaflet map with OpenStreetMap tiles for choosing the complaint location.
- Reverse geocoding of the chosen point through the public Nominatim service.
- Latitude, longitude and address stored with each complaint.

### Security Features
- JWT bearer tokens (HS256, 60-minute expiry) and role checks on protected endpoints.
- OTPs stored only as SHA-256 hashes, valid for 5 minutes, limited to 5 attempts, with a 60-second resend wait.
- Staff accounts are created inactive and must verify their email and be activated by an admin before they can log in.
- Citizens can only read their own complaints (ownership filter in the query).
- Request validation with Pydantic; CORS restricted to `http://localhost:5173`.

---

## 3. System Architecture

The React single-page app talks to the FastAPI backend over REST with a JWT bearer token. On complaint submission the backend calls the ML module in-process (the model is a `joblib` file loaded once). Data is stored in SQLite through SQLAlchemy. The map tiles and reverse geocoding are requested directly by the browser.

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React + Vite + Tailwind"]
        MAP["Leaflet map"]
    end

    subgraph Backend["FastAPI backend"]
        R1["auth router"]
        R2["complaints router"]
        R3["admin router"]
        R4["department router"]
        ML["ml_service"]
    end

    subgraph MLM["ML module"]
        GS["grievance_service"]
        PRE["preprocess"]
        CLF["TF-IDF + Logistic Regression"]
        RT["routing rules"]
    end

    DB[("SQLite")]
    OSM["OpenStreetMap tiles"]
    NOM["Nominatim"]

    UI -->|"REST and JWT"| R1
    UI --> R2
    UI --> R3
    UI --> R4
    MAP --> OSM
    MAP --> NOM
    R2 --> ML
    ML --> GS
    GS --> PRE --> CLF
    GS --> RT
    R1 --> DB
    R2 --> DB
    R3 --> DB
    R4 --> DB
```

---

## 4. Technology Stack

| Technology | Purpose | Actual usage in this project |
|---|---|---|
| Python | Backend and ML language | Backend, ML module, dataset notebooks. The code uses `X \| None` type syntax, so Python 3.10 or newer is required. |
| FastAPI + Uvicorn | REST API | `backend/app/main.py` plus four routers (`auth`, `complaints`, `admin`, `department`). |
| SQLAlchemy 2 + SQLite | Persistence | Tables are created at startup with `create_all`; there is no migration tool. |
| Pydantic | Validation | Request and response schemas in `backend/app/schemas/`. |
| python-jose | JWT | Access tokens signed with HS256. |
| scikit-learn 1.9.1 | ML | `TfidfVectorizer`, `FeatureUnion`, `LogisticRegression`, metrics. |
| pandas, joblib | Data and model I/O | Dataset handling; the trained pipeline is loaded from `ml/models/grievance_classifier.joblib`. |
| React 19 + Vite | Frontend | Single-page app with React Router. |
| Tailwind CSS 4 | Styling | Via `@tailwindcss/vite`. |
| Axios | HTTP client | `frontend/src/api/client.js`, with an interceptor that adds the bearer token. |
| Leaflet + OpenStreetMap | Map | Location picker with reverse geocoding through Nominatim. |
| lucide-react, Recharts | UI | Declared as frontend dependencies. |
| Oxlint | Linting | `npm run lint`. |
| argon2-cffi | Password hashing library | Installed and wrapped in `core/security.py`, but the current login flow is OTP-only. |


### 4.1 Frontend Architecture and Implementation

The frontend is a React 19 single-page application built with Vite and styled with Tailwind CSS 4. It is branded **NagarSetu** and provides role-specific experiences for citizens, administrators and department personnel. React Router is used to navigate between application pages, while the frontend API client communicates with the FastAPI backend.

#### Frontend responsibilities

- Render the public landing page and authentication screens.
- Provide the citizen complaint submission and complaint-tracking experience.
- Display administrator tools for complaint monitoring, filtering, manual review and staff account management.
- Display department tools for viewing assigned complaints and updating their status.
- Restrict protected pages according to the authenticated user's role.
- Collect complaint location information through an interactive Leaflet map.
- Present API data through reusable layout and status components.

#### Frontend technology and libraries

| Technology / library | Frontend responsibility |
|---|---|
| React 19 | Component-based user interface and application state. |
| Vite | Development server and production build tooling. |
| React Router | Client-side navigation and protected application routes. |
| Tailwind CSS 4 | Utility-first styling, integrated through `@tailwindcss/vite`. |
| Axios | HTTP requests to the FastAPI backend. |
| Leaflet | Interactive complaint-location map. |
| OpenStreetMap | Map tiles displayed by the location picker. |
| Nominatim | Reverse geocoding of a selected map point into an address. |
| lucide-react | Icon components declared as a frontend dependency. |
| Recharts | Charting library declared as a frontend dependency for dashboard visualisations. |
| Oxlint | Frontend linting through `npm run lint`. |

#### Application entry point and routing

`frontend/src/App.jsx` defines the application routes and role-protected routes. The current route groups are:

| Route | Intended access / purpose |
|---|---|
| `/` | Public landing page. |
| `/login` | Citizen registration and OTP login. |
| `/staff-console/login` | Staff login entry point. |
| `/department-console/login` | Department login entry point. |
| `/submit` | Citizen complaint submission. |
| `/complaints` | Citizen's complaint list. |
| `/complaints/:id` | Details for one of the citizen's complaints. |
| `/staff-console` | Admin console. |
| `/admin/accounts` | Admin staff-account management. |
| `/department-console` | Department console. |

The staff and department login paths use the same OTP login page. Protected routes rely on the user's authenticated session and role; the backend independently enforces authorisation on protected API endpoints.

#### API client and backend integration

The frontend API integration is organised under `frontend/src/api/`:

- `client.js` configures the Axios client, uses the configured API base URL and adds the JWT bearer token to requests through an interceptor.
- `MockService.js` provides a mock API for frontend work that does not require the backend.

The frontend can run in either mock mode or real-backend mode. The `VITE_USE_MOCK_API` setting controls the selection. Set it to `false` to send requests to FastAPI; otherwise the frontend uses the mock API. The API base URL can be set with `VITE_API_BASE_URL` and defaults to `http://localhost:8000/api`.

When using the real backend, the typical request flow is:

1. The user completes OTP verification through the authentication interface.
2. The frontend receives the access token from the backend.
3. The API client attaches the token as a bearer token to protected requests.
4. The backend checks the token and the user's role before returning protected data or performing an operation.
5. The frontend renders the returned data in the relevant citizen, admin or department page.

The frontend does not perform the machine-learning classification itself. Complaint classification, priority assignment, department mapping and manual-review decisions are performed by the backend's ML and application services.

#### Citizen-facing interface

The citizen-facing pages support registration and OTP login, complaint submission, map-based location selection and complaint tracking. A citizen selects one of the supported languages (English, Hindi or Hinglish), enters a complaint description and provides an address and map location. The complaint is submitted to the backend for classification and routing.

The complaint list and detail pages show the citizen's own complaint information. The citizen-facing API responses intentionally do not expose internal ML fields such as the predicted category, model score, priority, department or manual-review flag.

#### Admin and department interfaces

The admin console presents complaint-management and monitoring functionality backed by the admin API. It supports dashboard statistics, complaint search and filters, the manual-review queue, manual classification and staff-account management.

The department console presents complaints assigned to the signed-in user's department. Department personnel can inspect complaint details, update status and provide remarks when resolving or rejecting a complaint. The backend limits department access to that department's assigned complaints; complaints awaiting manual review are not shown to department users until an administrator classifies them.

#### Map and location picker

The frontend includes a reusable map location picker (`LocationPickerMap`) implemented with Leaflet. It displays OpenStreetMap tiles and allows a citizen to choose a point for the complaint. The selected coordinates are reverse-geocoded through the public Nominatim service, and the resulting address, latitude and longitude are submitted with the complaint.

Map tiles and reverse-geocoding requests are made by the browser rather than proxied through the FastAPI application. Use these public services responsibly and review their usage policies before deploying the application for wider use.

#### Reusable UI components

The frontend source includes a shared `components/` directory. Components identified in the repository include:

- `PortalLayout` — shared portal layout structure.
- `LocationPickerMap` — interactive map-based location selection.
- `StatusBadge` — visual representation of complaint status.

The `pages/` directory contains the citizen, admin and department page implementations. Refer to the source tree for the complete component and page inventory.

#### Frontend development commands

Run these commands from the `frontend/` directory:

```powershell
npm install
npm run dev
```

To check the frontend and create a production build:

```powershell
npm run lint
npm run build
```

Vite normally serves the development frontend at `http://localhost:5173`. The backend CORS configuration currently allows `http://localhost:5173`; if Vite uses another port, update the allowed origin in `backend/app/main.py`.

#### Frontend configuration

Create `frontend/.env` for local development:

```env
# false connects to the FastAPI backend; other values use the mock API
VITE_USE_MOCK_API=false

# Optional; defaults to http://localhost:8000/api
VITE_API_BASE_URL=http://localhost:8000/api
```

Vite exposes variables prefixed with `VITE_` to the browser bundle. Do not place secrets, private keys, database credentials or backend signing keys in this file.

#### Frontend testing status

The repository provides `npm run lint` and `npm run build` as frontend quality checks. At the time this README was prepared, there is no automated frontend test suite in the repository. The UI should therefore also be checked manually in both mock mode and real-backend mode, including citizen, admin and department workflows.

---

## 5. Project Structure

```text
Municipal-grievance/
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py                  FastAPI app, CORS, router registration
│       ├── config.py                Environment loading (reads .env from the repo root)
│       ├── database.py              SQLAlchemy engine and session
│       ├── core/
│       │   ├── dependencies.py      JWT user lookup, citizen role check
│       │   └── security.py          Token creation, Argon2 helpers
│       ├── models/                  user, complaint, otp, status_history
│       ├── schemas/                 Pydantic request/response models
│       ├── routers/                 auth, complaints, admin, department
│       └── services/
│           ├── ml_service.py        Calls the ML module
│           └── otp_service.py       OTP generation and verification
├── ml/
│   ├── models/                      grievance_classifier.joblib (active),
│   │                                grievance_classifier_before_augmentation.joblib
│   ├── notebooks/                   Dataset inspection and model training
│   ├── reports/                     Metrics and comparison outputs
│   ├── src/
│   │   ├── predict.py               Category prediction + review flag
│   │   ├── grievance_service.py     Full pipeline entry point (process_complaint)
│   │   ├── routing.py               Priority rules, department map, hazard routing
│   │   ├── compare_models.py        Feature/classifier comparison
│   │   ├── train_augmented_candidate.py, finalize_combined_model.py,
│   │   │   augment_hinglish_roads.py, error_analysis.py
│   │   └── test_priority.py         Priority test script
│   ├── INTEGRATION.md, README.md
│   └── requirements.txt
├── nlp/
│   ├── preprocess.py                Text cleaning used in training and inference
│   ├── priority.py                  Earlier keyword list (not used by the current pipeline)
│   ├── data/processed/              Cleaned datasets (2,400-row grievance set and others)
│   ├── docs/dataset_report.md       Dataset sources and audit summary
│   └── notebooks/                   Data extraction, balancing, quality audit
├── frontend/
│   ├── package.json, vite.config.js
│   └── src/
│       ├── App.jsx                  Routes and role-protected routes
│       ├── api/client.js            API client (real backend or mock)
│       ├── api/MockService.js       Mock API for backend-free UI work
│       ├── components/              PortalLayout, LocationPickerMap, StatusBadge, ...
│       └── pages/                   Citizen, admin and department pages
├── create_admin_user.py             Creates a test admin account
├── create_department_user.py        Creates a test department account
├── API_INTEGRATION.md               Frontend-backend integration notes
└── .gitignore
```

---

## 6. Machine Learning Methodology

### Dataset

The processed dataset (`nlp/data/processed/municipal_grievances_2400_clean.csv`) has **2,400 complaints**: 100 per category per language (English, Hindi, Hinglish). Sources, as recorded in `nlp/docs/dataset_report.md`:

| Source type | Rows |
|---|---|
| Real open data (OpenCity.in, I Change My City, Bengaluru) | 748 |
| Synthetic, generated (based on a Kaggle citizen grievance dataset) | 882 |
| Synthetic translation (grounded in real records) | 770 |

Training, validation and final-test splits were created with group-aware separation to limit overlap between similar and translated complaints: 1,563 / 366 / 471 rows. Twenty targeted synthetic Hinglish road-complaint examples were later added to the training set (1,583 rows) to produce the active model.

### Pipeline

```mermaid
flowchart TD
    A["Complaint text"] --> B["clean_text: Unicode NFC, strip URLs and mentions,<br/>mask phone and email, lowercase Latin, keep Devanagari"]
    B --> C["TF-IDF word 1-2 grams"]
    B --> D["TF-IDF character 2-5 grams"]
    C --> E["FeatureUnion"]
    D --> E
    E --> F["Logistic Regression, class_weight balanced"]
    F --> G["Predicted category and model score"]
    G --> H{"Score below 0.40?"}
    A --> I["Rule-based priority: High or Normal"]
    A --> J{"Category-specific hazard phrase?"}
    J -->|"Yes"| K["Department of the hazard category"]
    J -->|"No"| H
    H -->|"Yes"| L["Department: Manual Review Required"]
    H -->|"No"| M["Department from category map"]
```

### Preprocessing
`nlp/preprocess.py` normalises Unicode, removes URLs and `@mentions`, masks Indian mobile numbers and email addresses, lowercases Latin text, collapses repeated letters, and removes characters outside Devanagari, Latin letters, digits and whitespace. Devanagari text is preserved. The same function is used at training time and at prediction time.

### Feature extraction
Two TF-IDF vectorizers are combined with `FeatureUnion`: word-level (1-2 grams, `min_df=2`, up to 100,000 features, sublinear TF) and character-level (2-5 grams, same limits). The character features add tolerance to spelling variation in Romanized text.

### Classifier
`LogisticRegression(class_weight="balanced", max_iter=3000)`. `ml/src/compare_models.py` compared word, character and combined features with Logistic Regression and Linear SVM on the validation set; combined features with Logistic Regression scored highest (see [Model Evaluation](#14-model-evaluation)).

### Category prediction and manual review
`predict_complaint()` returns the highest-probability class and its score. When the score is below **0.40** (`review_required = true`), the complaint is not routed automatically. The score is the model's raw probability output, not a calibrated probability, and the threshold is provisional.

### Priority assignment
`ml/src/routing.py` assigns **High** when the text contains a general emergency phrase (for example "accident", "fire", "life threatening") or a category-specific hazard phrase (for example "sewage overflowing into house", "exposed electrical wire", "tree fallen on road"), in English, Hindi or Hinglish. Everything else is **Normal**. Matching is by phrase, not by learned model.

### Department mapping

| Category | Department |
|---|---|
| Waste & Sanitation | Waste Management Department |
| Roads & Potholes | Roads and Infrastructure Department |
| Water Supply | Water Supply Department |
| Drainage & Sewage | Drainage and Sewerage Department |
| Streetlights | Electrical / Streetlight Department |
| Parks & Public Spaces | Parks and Public Spaces Department |
| Public Health & Hygiene | Public Health Department |
| Municipal Certificates | Municipal Administration Department |

A matched category-specific hazard phrase routes the complaint to that hazard category's department even if the model predicted another category or flagged it for review. These mappings are application-level definitions and would need alignment with a real municipality.

### Manual review mechanism
Complaints with `review_required = true` get the department `Manual Review Required`. They appear in the admin manual-review queue. An admin chooses a category through `PATCH /api/admin/complaints/{complaint_id}/classify`; the backend then sets the matching department and clears the review flag. Department users cannot see complaints that still need review.

---

## 7. Installation and Setup (Windows)

All commands use PowerShell and are run from the repository root unless stated.

### 7.1 Prerequisites
- Git
- Python 3.10 or newer (the repository does not pin a version)
- Node.js and npm, a current LTS release (the repository does not pin a version)

### 7.2 Clone the repository
```powershell
git clone https://github.com/sajjachau28-afk/Municipal-grievance.git
cd Municipal-grievance
```

### 7.3 Backend: virtual environment and dependencies
```powershell
python -m venv venv
venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
```
If PowerShell blocks the activation script, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once and retry.

`backend/requirements.txt` already contains the ML dependencies (pandas, scikit-learn 1.9.1, joblib), so `ml/requirements.txt` is not needed to run the application. `nlp/requirements.txt` is a full pinned environment (including Jupyter) for the dataset notebooks only.

### 7.4 Backend environment variables
`backend/config.py` reads `.env` from the **repository root**, while the template lives in `backend/`. Copy it to the root:
```powershell
Copy-Item backend\.env.example .env
```
Generate a secret key and paste it as `SECRET_KEY` in `.env`:
```powershell
python -c "import secrets; print(secrets.token_urlsafe(64))"
```

### 7.5 Database setup
There is no manual step. The SQLite file `backend/municipal_grievance.db` and all tables are created automatically the first time the backend starts. Set `DATABASE_URL` in `.env` to use a different database.

### 7.6 ML model setup
The trained model `ml/models/grievance_classifier.joblib` is committed to the repository, so no training is required. To confirm it loads:
```powershell
python ml/src/predict.py
```
This prints predictions for three sample complaints. Retraining from scratch is not a one-command task; see [Limitations](#17-limitations).

### 7.7 Frontend dependencies and environment
In a second terminal:
```powershell
cd frontend
npm install
```
Create `frontend/.env` (see [Environment Variables](#8-environment-variables)). **The frontend uses a built-in mock API unless `VITE_USE_MOCK_API` is set to `false`.**
```powershell
Set-Content -Path .env -Value "VITE_USE_MOCK_API=false`nVITE_API_BASE_URL=http://localhost:8000/api"
```

### 7.8 Start the backend (Terminal 1, repository root, venv active)
```powershell
python -m uvicorn app.main:app --app-dir backend --reload
```

### 7.9 Start the frontend (Terminal 2)
```powershell
cd frontend
npm run dev
```

### 7.10 Create test staff accounts (optional, after the backend has started once)
The seed scripts do not create tables, so start the backend first.
```powershell
python create_admin_user.py
python create_department_user.py
```
These create `admin@test.com` and `waste.department@test.com`, both pre-verified and active. They are for local development only.

---

## 8. Environment Variables

### Backend: `.env` in the repository root

Based on `backend/.env.example` and `backend/app/config.py`:

```env
# Required unless DEBUG=true. Use a long random value; never commit the real file.
SECRET_KEY=replace_with_a_long_random_secret_key

# Set to true only for local development.
DEBUG=true

# Optional. Defaults to sqlite:///backend/municipal_grievance.db
# DATABASE_URL=sqlite:///./backend/municipal_grievance.db
```

| Variable | Required | Notes |
|---|---|---|
| `SECRET_KEY` | Yes when `DEBUG` is not `true` | Used to sign JWTs. The app refuses to start without it when `DEBUG` is false. |
| `DEBUG` | No (default `false`) | Parsed as a boolean string. |
| `DATABASE_URL` | No | SQLAlchemy URL. |

`backend/.env.example` also lists `ALGORITHM` and `ACCESS_TOKEN_EXPIRE_MINUTES`, but `config.py` hard-codes `HS256` and `60` and does not read those variables.

### Frontend: `frontend/.env`

The repository has no frontend template. Create `frontend/.env` with:

```env
# false = talk to the real FastAPI backend; anything else = built-in mock API
VITE_USE_MOCK_API=false

# Optional. Defaults to http://localhost:8000/api
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## 9. Running the Application

With both terminals running:

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 (Vite default) |
| Backend API | http://localhost:8000 |
| Interactive API docs (Swagger) | http://localhost:8000/docs |
| Health check | http://localhost:8000/api/health |

The backend accepts cross-origin requests only from `http://localhost:5173`. If Vite starts on a different port, update the `allow_origins` list in `backend/app/main.py`.

**Frontend routes**

| Route | Access |
|---|---|
| `/` | Public home page |
| `/login` | Citizen registration and OTP login |
| `/staff-console/login`, `/department-console/login` | Staff login (same OTP login page) |
| `/submit`, `/complaints`, `/complaints/:id` | Citizen |
| `/staff-console`, `/admin/accounts` | Admin |
| `/department-console` | Department |

**Logging in.** The backend does not send OTPs. In development it prints them in the backend terminal as `[DEVELOPMENT OTP] Contact: ... | OTP: 123456`. Request an OTP on the login page, then read the code from that terminal.

---

## 10. Application Workflow

```mermaid
flowchart TD
    A["Citizen registers and logs in with OTP"] --> B["Submit complaint: text, language, address, map location"]
    B --> C["Backend: ML classification, category and model score"]
    C --> D["Rule-based priority: High or Normal"]
    C --> E{"Category-specific hazard phrase?"}
    E -->|"Yes"| F["Route to hazard department"]
    E -->|"No"| G{"Model score below 0.40?"}
    G -->|"Yes"| H["Flag for manual review"]
    G -->|"No"| I["Route by category map"]
    H --> J["Admin selects category, department assigned"]
    J --> K["Department personnel see the complaint"]
    F --> K
    I --> K
    K --> L["Status: Assigned, In Progress, Resolved or Rejected, with remarks"]
    L --> M["Citizen views status in My Complaints"]
```

Every new complaint starts with the status `Submitted`. Status changes are made by department personnel and recorded in a status-history table.

---

## 11. User Roles

| Role | Created by | Can do |
|---|---|---|
| **Citizen** | Public registration | Register, log in with OTP, submit complaints, view only their own complaints and status. Cannot see ML category, score, priority, department or review flag. |
| **Administrator** | Backend provisioning (`create_admin_user.py`) or another admin | View all complaints with filters, dashboard statistics and analytics, handle the manual-review queue, create and activate/deactivate staff accounts. Cannot deactivate their own account. |
| **Department Personnel** | An admin (account is assigned to one department) | View and update only complaints routed to their department (excluding those awaiting manual review), set status with remarks, view status history. Cannot change the classification or department. |

Public registration only creates citizen accounts. Staff accounts created by an admin start inactive and unverified.

---

## 12. API Documentation

Base URL: `http://localhost:8000`. Interactive documentation is available at `/docs`. Protected endpoints require `Authorization: Bearer <access_token>`.

### Authentication

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register a citizen account |
| POST | `/api/auth/send-otp` | None | Generate an OTP (printed in the backend terminal) |
| POST | `/api/auth/verify-otp` | None | Verify the OTP and receive a JWT |
| GET | `/api/auth/me` | Any logged-in user | Current user details |

Request bodies (provide **either** `email` **or** `mobile`, never both):

```json
POST /api/auth/register   { "name": "Asha Rao", "email": "asha@example.com" }
POST /api/auth/send-otp   { "email": "asha@example.com" }
POST /api/auth/verify-otp { "email": "asha@example.com", "otp": "123456" }
```

`verify-otp` returns `{ "access_token": "...", "token_type": "bearer", "verified": true, "active": true }`. For an inactive staff account it returns `verified: true, active: false` and no token. Mobile numbers must be valid 10-digit Indian numbers (optionally prefixed `+91`).

### Complaints (citizen)

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/api/complaints/` | Citizen | Submit a complaint (runs the ML pipeline) |
| GET | `/api/complaints/my` | Citizen | List the caller's complaints |
| GET | `/api/complaints/my/{complaint_id}` | Citizen | One of the caller's complaints |

```json
POST /api/complaints/
{
  "complaint_text": "Garbage has not been collected for several days.",
  "language": "English",
  "address": "Yelahanka New Town, Bengaluru",
  "latitude": 13.1007,
  "longitude": 77.5963
}
```

`complaint_text` must be 5 to 5,000 characters; `language` is `English`, `Hindi` or `Hinglish`. The `201` response contains `complaint_id` (format `MGC-XXXXXXXXXXXX`), `complaint_text`, `language`, `address`, `latitude`, `longitude`, `status` and `created_at`.

### Admin

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Dashboard statistics |
| GET | `/api/admin/analytics` | Admin | Category, language, priority, status and department distributions |
| GET | `/api/admin/complaints` | Admin | List complaints; query filters `search`, `complaint_id`, `category`, `language`, `priority`, `status`, `date_from`, `date_to` |
| GET | `/api/admin/complaints/{complaint_id}` | Admin | Complaint detail including ML fields |
| GET | `/api/admin/manual-review` | Admin | Complaints flagged for manual review (optional `search`) |
| PATCH | `/api/admin/complaints/{complaint_id}/classify` | Admin | Assign a category to a flagged complaint |
| GET | `/api/admin/accounts` | Admin | List admin and department accounts |
| POST | `/api/admin/accounts` | Admin | Create a staff account |
| PATCH | `/api/admin/accounts/{user_id}/status` | Admin | Activate or deactivate a staff account |

```json
PATCH /api/admin/complaints/{complaint_id}/classify   { "category": "Waste & Sanitation" }
POST  /api/admin/accounts   { "name": "...", "email": "...", "role": "department", "department": "Water Supply Department" }
PATCH /api/admin/accounts/{user_id}/status   { "is_active": true }
```

`classify` returns `409` if the complaint is not awaiting manual review. Admin accounts must not have a department; department accounts must have one of the eight valid department names.

### Department

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/api/department/stats` | Department | Total, pending, in progress, resolved, rejected counts |
| GET | `/api/department/complaints` | Department | Own-department complaints; optional `status` and `search` |
| GET | `/api/department/complaints/{complaint_id}` | Department | Complaint detail |
| PATCH | `/api/department/complaints/{complaint_id}/status` | Department | Update status |
| GET | `/api/department/complaints/{complaint_id}/history` | Department | Status history |

```json
PATCH /api/department/complaints/{complaint_id}/status
{ "status": "Resolved", "remarks": "Garbage cleared and area cleaned." }
```

Allowed statuses: `Assigned`, `In Progress`, `Resolved`, `Rejected`. `Resolved` and `Rejected` require non-empty `remarks`, and a complaint already `Resolved` or `Rejected` cannot be changed.

### Utility

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/` | None | API running message |
| GET | `/api/health` | None | Health check |

---

## 13. Screenshots

The repository does not yet contain screenshots. Create a `screenshots/` folder in the repository root, capture the screens below, then uncomment the image lines.

| Section | Suggested file name | What to capture |
|---|---|---|
| Landing page | `screenshots/landing-page.png` | Home page `/` |
| Citizen dashboard | `screenshots/citizen-dashboard.png` | `/complaints` with at least one complaint |
| Complaint submission form | `screenshots/complaint-form.png` | `/submit` with text and language filled in |
| Interactive map | `screenshots/location-map.png` | Map picker with a marker and the reverse-geocoded address |
| Admin dashboard | `screenshots/admin-dashboard.png` | `/staff-console` with statistics and the complaint list |
| Department dashboard | `screenshots/department-dashboard.png` | `/department-console` with a status update open |
| Complaint tracking | `screenshots/complaint-tracking.png` | Citizen complaint detail showing the status timeline |
| ML classification result | `screenshots/ml-classification.png` | Admin complaint detail showing category, score, priority and department |

<!-- Uncomment after adding the images:
![Landing page](screenshots/landing-page.png)
![Citizen dashboard](screenshots/citizen-dashboard.png)
![Complaint submission form](screenshots/complaint-form.png)
![Interactive map](screenshots/location-map.png)
![Admin dashboard](screenshots/admin-dashboard.png)
![Department dashboard](screenshots/department-dashboard.png)
![Complaint tracking](screenshots/complaint-tracking.png)
![ML classification result](screenshots/ml-classification.png)
-->

---

## 14. Model Evaluation

All figures below come from the JSON/CSV files committed in `ml/reports/`.

### Active model (augmented): validation results

The model currently loaded by the application is `Combined TF-IDF + Logistic Regression (augmented)`, trained on 1,583 rows and evaluated on the 366-row validation set (`ml/reports/augmented_candidate/`).

| Metric | Result |
|---|---|
| Accuracy | 92.62% |
| Macro precision | 93.03% |
| Macro recall | 92.94% |
| Macro F1-score | 92.76% |

| Language | Samples | Accuracy | Macro F1 |
|---|---|---|---|
| English | 128 | 88.28% | 89.04% |
| Hindi | 122 | 95.08% | 94.95% |
| Hinglish | 116 | 94.83% | 94.72% |

### Original combined model: final-test results

`ml/reports/final_combined_model/test_metrics.json` reports the following on the 471-row final-test set, for the model trained on 1,929 rows (training plus validation) **before the Hinglish road augmentation**:

| Metric | Result |
|---|---|
| Accuracy | 92.57% |
| Macro precision | 92.57% |
| Macro recall | 92.46% |
| Macro F1-score | 92.48% |

**These test figures belong to the original model (`grievance_classifier_before_augmentation.joblib`), not to the active augmented model.** The augmented model has not yet been evaluated on the final-test set, so no test-set accuracy is claimed for the deployed model.

### Feature and classifier comparison (validation set)

| Features | Classifier | Accuracy | Macro F1 |
|---|---|---|---|
| Word + character | Logistic Regression | 92.62% | 92.75% |
| Character | Logistic Regression | 92.08% | 92.16% |
| Word + character | Linear SVM | 92.08% | 92.08% |
| Character | Linear SVM | 91.80% | 91.90% |
| Word | Linear SVM | 91.53% | 91.57% |
| Word | Logistic Regression | 90.98% | 91.16% |

Confusion matrices and per-class reports are in `ml/reports/`. Because 1,652 of the 2,400 rows are synthetic or translated, these numbers should not be read as performance on real-world complaints.

---

## 15. Future Enhancements

The following are **not implemented** and are listed as possible directions:

- Additional Indian regional languages (for example Kannada) and native-script support beyond Hindi.
- Multilingual transformer models (for example MuRIL) compared against the current baseline.
- Image-based complaint classification.
- Email and SMS delivery for OTPs and for status-change notifications.
- Geographic complaint analytics (hotspot maps) using the stored coordinates.
- A mobile application.
- Advanced administrative reporting and exports.
- Duplicate-complaint detection and multi-issue (multi-label) classification.
- Calibration and validation of the manual-review threshold; evaluation of the active model on the held-out test set.
- Automated backend tests and database migrations.

---

## 16. Testing

- `python -m ml.src.test_priority` runs 12 bundled priority cases. At the time of writing, 11 pass; "An electric wire is exposed and dangerous" returns Normal rather than High (the hazard rule matches specific phrases such as "exposed electrical wire").
- There is no automated backend or frontend test suite. `pytest` and `httpx` are listed in `backend/requirements.txt`, but the repository has no test files.
- Frontend: `npm run lint` (Oxlint) and `npm run build`.
- API behaviour can be exercised interactively at `/docs`.

---

## 17. Limitations

- **Data:** The 2,400-row dataset is mostly synthetic or translated (1,652 rows). Reported accuracy is not evidence of performance on real complaints.
- **Evaluation:** The active augmented model has been validated but not tested on the final-test set. The 0.40 review threshold is provisional, and the model score is not a calibrated probability.
- **English performance:** Validation macro F1 is lower for English (89.04%) than for Hindi and Hinglish (about 95%).
- **Single category:** Each complaint receives one category; complaints describing several issues may be misrouted or need review.
- **Priority:** Priority is phrase matching with only two levels (High, Normal) and can miss urgent complaints that do not use a listed phrase.
- **Language selection:** The citizen chooses English, Hindi or Hinglish on the form; the system does not detect the language automatically.
- **OTP and notifications:** OTPs are printed to the backend terminal; no email or SMS provider is configured, and no status notifications are sent.
- **Mock mode:** The frontend uses the mock API by default. It must be switched off to use the backend.
- **Citizen tracking:** The citizen status timeline is derived from the current status. Detailed status history is exposed to department users only.
- **Configuration:** The CORS origin is hard-coded to `http://localhost:5173`; `ALGORITHM` and the token lifetime are hard-coded.
- **Retraining:** The training scripts expect intermediate files (`ml/reports/model_train*.csv`, `validation.csv`, `final_test.csv`) that are not committed, and raw data in `nlp/data/raw/` is git-ignored. Regenerating them requires the notebooks and source datasets.
- **Operations:** SQLite and `create_all` suit development only; there is no migration tool, and the test accounts created by the seed scripts must not be used outside local development.
- **Department names** are application-level definitions, not those of an actual municipality.

---

## 18. Contributors

1. Mansi Singh
2. Pragati Mishra
3. Sajja Chaulagain
4. K H Keerthana

---

## 19. Academic Project Information

| | |
|---|---|
| **Project** | Regional-Language Municipal Grievance Classifier |
| **Institution** | BMS Institute of Technology and Management, Bengaluru |
| **Academic Year** | 2026-27 |
| **Project Type** | Mini Project |

---

## 20. License

No license has been specified for this repository yet. Until one is added, all rights are reserved by the authors by default. Before making the repository public or accepting contributions, add an appropriate `LICENSE` file (for example MIT or Apache-2.0) after agreeing on the terms with your guide and team.
