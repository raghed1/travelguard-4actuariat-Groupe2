# TravelGuard — Plateforme intelligente de gestion des assurances voyage

<p align="center">
  <strong>Une plateforme intelligente pour simplifier et optimiser la gestion des assurances voyage.</strong>
</p>

---

## Présentation du projet

**TravelGuard** est une plateforme web intelligente basée sur une architecture microservices. Elle permet de centraliser la gestion des assurances voyage, le suivi des déplacements, le traitement des sinistres et la gestion des indemnisations.

Grâce à l'intégration de l'intelligence artificielle, TravelGuard propose également des fonctionnalités avancées d'analyse des risques, de recommandation d'assurances et de détection des réclamations potentiellement frauduleuses.

### Problématique

Comment concevoir une plateforme intelligente et distribuée permettant de centraliser la gestion des assurances voyage, d'automatiser le traitement des sinistres et des indemnisations et d'améliorer la fiabilité des décisions grâce à l'intelligence artificielle ?

### Objectifs

- Centraliser la gestion des contrats et des garanties d'assurance.
- Faciliter l'enregistrement et le suivi des voyages.
- Simplifier la déclaration et le traitement des sinistres.
- Automatiser le calcul des indemnisations.
- Exploiter l'intelligence artificielle pour analyser les risques et détecter les anomalies.
- Garantir une architecture évolutive, modulaire et indépendante.

---

## Architecture du projet

TravelGuard repose sur cinq microservices indépendants, chacun responsable d'un domaine fonctionnel précis.

| Microservice | Responsabilité |
|---|---|
| **MS1 — Assurance** | Gestion des contrats, produits, garanties, exclusions et tarification. |
| **MS2 — Voyage** | Gestion des voyageurs, destinations, itinéraires et documents de voyage. |
| **MS3 — Réclamations** | Déclaration, suivi, analyse et traitement des sinistres. |
| **MS4 — Indemnisation** | Calcul des compensations, validation et suivi des paiements. |
| **MS5 — TravelGuard AI** | Analyse des risques, recommandations, détection de fraude et prédictions financières. |

### Architecture générale

```mermaid
flowchart TB
    U[Utilisateurs]
    F[Frontend Angular]
    G[API Gateway]

    U --> F --> G

    G --> MS1[MS1 - Assurance]
    G --> MS2[MS2 - Voyage]
    G --> MS3[MS3 - Réclamations]
    G --> MS4[MS4 - Indemnisation]

    MS1 --> DB1[(MySQL)]
    MS2 --> DB2[(PostgreSQL)]
    MS3 --> DB3[(PostgreSQL / MongoDB)]
    MS4 --> DB4[(MySQL)]

    MS1 <--> MQ[RabbitMQ]
    MS2 <--> MQ
    MS3 <--> MQ
    MS4 <--> MQ
    MS5[MS5 - TravelGuard AI] <--> MQ

    MS1 --> MS5
    MS2 --> MS5
    MS3 --> MS5
    MS4 --> MS5
```

### Parcours fonctionnel principal

1. Le voyageur souscrit à un contrat d'assurance.
2. Le service Assurance crée le contrat.
3. Le voyageur enregistre son voyage auprès du service Voyage.
4. Un incident survient pendant le voyage.
5. Le voyageur déclare un sinistre auprès du service Réclamations.
6. Le service Assurance vérifie les garanties applicables.
7. TravelGuard AI analyse les risques et les éventuelles anomalies.
8. Le gestionnaire examine le dossier et prend une décision.
9. Si le dossier est approuvé, le service Indemnisation calcule la compensation.
10. Le paiement est traité et le voyageur peut suivre son dossier.

---

## Technologies utilisées

### Backend
- Java
- Spring Boot
- Spring Cloud
- Spring Cloud Gateway
- Spring Cloud Netflix Eureka
- Spring Cloud Config
- OpenFeign

### Frontend
- Angular
- TypeScript
- HTML5 / CSS3

### Intelligence artificielle
- Python
- FastAPI
- Scikit-learn
- Pandas
- NumPy
- XGBoost

### Communication et infrastructure
- RabbitMQ
- Docker
- Docker Compose
- Keycloak

### Bases de données
- MySQL
- PostgreSQL
- MongoDB (selon les choix d'implémentation)

---

## Structure du repository

```text
TravelGuard/
│
├── Backend/
│   ├── ms-assurance/
│   ├── ms-voyage/
│   ├── ms-reclamations/
│   ├── ms-indemnisation/
│   ├── ms-ai/
│   ├── api-gateway/
│   ├── eureka-server/
│   └── config-server/
│
├── Frontend/
│   └── travelguard-angular/
│
├── Infrastructure/
│   ├── docker-compose.yml
│   ├── rabbitmq/
│   ├── keycloak/
│   └── configuration/
│
├── Documentation/
│   ├── Presentation/
│   ├── Diagrams/
│   ├── API/
│   └── Dossier_Technique.docx
│
└── README.md
```

---

## Communication entre microservices

TravelGuard utilise deux mécanismes de communication complémentaires.

### Communication synchrone — REST / OpenFeign

Utilisée lorsqu'un microservice a besoin d'une réponse immédiate d'un autre service.

Exemple : le service Voyage contacte le service Assurance afin de vérifier la validité d'un contrat avant d'enregistrer un déplacement.

### Communication asynchrone — RabbitMQ

Utilisée pour transmettre des événements métier sans bloquer le service émetteur.

Principaux événements :

| Événement | Émetteur | Destinataire |
|---|---|---|
| `ContractCreated` | Assurance | Voyage, IA |
| `TravelRegistered` | Voyage | IA |
| `ClaimSubmitted` | Réclamations | Assurance, IA |
| `CoverageVerified` | Assurance | Réclamations |
| `FraudAnalysisCompleted` | IA | Réclamations |
| `ClaimApproved` | Réclamations | Indemnisation |
| `CompensationCreated` | Indemnisation | Réclamations |
| `PaymentCompleted` | Indemnisation | Réclamations |

---

## Fonctionnalités intelligentes

TravelGuard AI apporte une couche d'intelligence aux différents services métier.

| Fonctionnalité | Description |
|---|---|
| Analyse des risques | Évaluation des risques associés aux destinations. |
| Recommandation d'assurance | Suggestion d'une formule adaptée au profil du voyageur. |
| Détection de fraude | Identification des réclamations présentant des anomalies. |
| Estimation de gravité | Évaluation de la gravité potentielle d'un sinistre. |
| Prévisions financières | Estimation des dépenses et des coûts associés. |

Les résultats de l'IA constituent une aide à la décision. Les décisions administratives d'approbation ou de rejet restent sous la responsabilité du gestionnaire.

---

## Lancer TravelGuard avec Docker Compose

Pour une base Assurance existante où `contracts.client_id` est obligatoire, exécuter une fois
`ALTER TABLE contracts MODIFY COLUMN client_id BIGINT NULL;` dans `travelguard_assurance`.
Le propriétaire du voyage et du contrat est identifié par le champ Keycloak `sub`.

Le tableau de bord [Intelligence artificielle](http://localhost:4200/intelligence-artificielle)
est réservé aux agents, gestionnaires et administrateurs. Les consommateurs RabbitMQ
conservent le dernier résultat par dossier dans le volume `ai-data` (SQLite, une instance).
Les événements antérieurs au déploiement ne sont pas rejoués automatiquement.

Depuis la racine du dépôt, utiliser Docker Compose v2 en mode conteneurs Linux.
Python 3 sert uniquement à générer les mots de passe locaux au premier démarrage.
Libérer les ports 4200, 8020, 8180, 8761, 8888 et 15673 avant de lancer la pile.

```sh
python Backend/compose_env.py
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
python Backend/smoke_compose.py
python Backend/smoke_roles.py
```

Le fichier `.env` est local et ignoré par Git. Le script conserve les valeurs existantes.
Conserver ce fichier avec les volumes, car les bases et Keycloak initialisent leurs comptes
au premier démarrage. Les données des installations locales ne sont pas importées.

- [Application Angular](http://localhost:4200) — Nginx transmet les chemins `/api` et `/actuator` à la passerelle. Pour développer avec `ng serve`, lancer uniquement `docker compose up -d --build --wait api-gateway`.
- [Swagger via la passerelle](http://localhost:8020/swagger-ui/index.html)
- [Eureka](http://localhost:8761)
- [Keycloak](http://localhost:8180) — compte de gestion `admin`, mot de passe `KC_ADMIN_PASSWORD` dans `.env`. Le realm de démonstration TravelGuard est importé automatiquement.
- [RabbitMQ](http://localhost:15673) — port configurable via `RABBIT_MANAGEMENT_PORT`, utilisateur `travelguard`, mot de passe `RABBIT_PASSWORD` dans `.env`.
- [Santé du Config Server](http://localhost:8888/actuator/health)

Pour arrêter les conteneurs en conservant les données, utiliser `docker compose down`.
Pour redémarrer après une modification du code, relancer `docker compose up -d --build --wait`.
Les fichiers de `Backend/config-repo` sont montés en lecture seule dans Config Server.

---

## Organisation du travail avec Git

Pour faciliter la collaboration, le projet utilise une stratégie de branches organisée.

### Branches principales

| Branche | Utilisation |
|---|---|
| `main` | Version stable du projet. |
| `develop` | Branche principale de développement. |

### Branches de fonctionnalités

```text
feature/ms-assurance
feature/ms-voyage
feature/ms-reclamations
feature/ms-indemnisation
feature/ms-ai
feature/frontend
feature/infrastructure
```

### Convention de commits

Utilisez des messages de commit explicites et cohérents :

```bash
feat: ajout de la gestion des contrats
fix: correction de la validation des garanties
refactor: amélioration de la structure du service
docs: mise à jour de la documentation
test: ajout des tests unitaires
chore: configuration de Docker
```

### Workflow de collaboration

1. Récupérer les dernières modifications de `develop`.
2. Créer une branche dédiée à la fonctionnalité.
3. Développer et tester les modifications.
4. Effectuer des commits explicites.
5. Ouvrir une Pull Request vers `develop`.
6. Faire vérifier les modifications avant leur fusion.

---

## Documentation

La documentation technique du projet comprend :

- Diagrammes de cas d'utilisation.
- Diagrammes de classes.
- Diagrammes d'architecture.
- Diagrammes de séquence.
- Documentation des API REST.
- Description des événements RabbitMQ.
- Documentation des bases de données.
- Guide d'installation et de déploiement.

Les documents sont disponibles dans le dossier `Documentation/`.

---

## Équipe de développement

**Projet académique — Architecture Microservices**

Équipe : Pioneer

Membres :
- Raghed Selmi
- yasmine Jbeli
- Aziz Akrout
- Jasser Missaoui

Établissement : **Esprit — École Supérieure Privée d'Ingénierie et de Technologies**

---

## Licence

Projet développé dans le cadre d'un projet académique.

Tous droits réservés aux membres de l'équipe de développement.
