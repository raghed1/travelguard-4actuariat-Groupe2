# TravelGuard, application web

Interface Angular de TravelGuard. Elle parle uniquement à la Gateway (`8020`) et se connecte avec Keycloak (`8180`).

## Démarrer

Il faut Node.js 22.22, 24.15 ou plus récent.

1. Démarrer le backend, dans cet ordre : Keycloak, RabbitMQ et les bases de données, Eureka, Config Server, les microservices, la Gateway.
   Avec Docker, `docker compose up -d --build --wait` à la racine du projet fait tout cela.
2. Démarrer l'application :

```bash
cd Frontend/travelguard-angular
npm install
npm start
```

3. Ouvrir <http://localhost:4200>.

L'adresse et le port sont fixés par le client `travelguard-front` du realm Keycloak : garder `localhost:4200`.
Les comptes de test sont dans `Backend/microservices/ms-reclamations/keycloak/travelguard-realm.json`.

Juste après le démarrage du backend, la Gateway peut répondre « Service temporairement indisponible » pendant environ une minute, le temps de découvrir les microservices.

## Parcours complet

1. **Gestionnaire** : ajouter une destination et des garanties.
2. **Client** : ajouter un voyage. Pour pouvoir déclarer un sinistre tout de suite, choisir un départ aujourd'hui.
3. **Gestionnaire** : créer le contrat du voyage, y ajouter des garanties, l'activer.
4. **Client** : déclarer un sinistre en trois étapes.
5. **Gestionnaire** : ouvrir la réclamation, lire le niveau de risque calculé par l'IA, approuver ou refuser.
6. **Gestionnaire** : calculer l'indemnisation, puis enregistrer le versement.
7. **Client** : suivre toutes les étapes dans la réclamation.

## Pages par rôle

| Page | CLIENT | AGENT | GESTIONNAIRE | ADMIN |
| --- | --- | --- | --- | --- |
| Voyages | les siens, ajout | tous, statut | tous, statut, suppression | comme le gestionnaire |
| Contrats | les siens | non | création, garanties, activation | comme le gestionnaire |
| Réclamations | les siennes, déclaration | lecture | décision | décision |
| Indemnisations | les siennes | lecture | calcul, versement | calcul, versement |
| Garanties | lecture | lecture | gestion | gestion |
| Destinations | non | non | gestion | gestion |
| État des services | non | non | non | oui |

Masquer une page ne protège rien : la Gateway et les microservices vérifient le jeton à chaque appel.

## Organisation du code

```text
src/app/
├── core/       connexion Keycloak (auth), appels à la Gateway (api), modèles, libellés
├── shared/     composants réutilisables : badge, fenêtre, itinéraire, états de chargement
├── layout/     menu et cadre de l'espace connecté
└── features/   une page ou un groupe de pages par dossier
src/styles.scss la palette et les styles communs
proxy.conf.mjs  relais /api vers la Gateway pendant le développement
```

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm start` | serveur de développement |
| `npm test` | tests unitaires |
| `npm run build` | version de production dans `dist/` |

La version de production a besoin d'un serveur web (nginx par exemple) qui relaie `/api` et `/actuator` vers la Gateway, comme le fait `proxy.conf.mjs` en développement.

## Limites connues

- Un justificatif est un **lien** vers un document : MS3 n'enregistre pas de fichier.
- Le backend ne donne pas le nom des clients. Le personnel voit la fin de leur identifiant Keycloak.
- Les types « Retard de vol » et « Autre » ne sont pas proposés : aucune garantie de MS1 ne les couvre.
