import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: '',
    canActivate: [authGuard()],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      {
        path: 'tableau-de-bord',
        title: 'Tableau de bord',
        loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'voyages',
        title: 'Voyages',
        loadComponent: () => import('./features/travels/travels').then((m) => m.Travels),
      },
      {
        path: 'contrats',
        title: 'Contrats',
        // MS1 ne donne pas la liste des contrats au rôle AGENT
        canActivate: [authGuard('CLIENT', 'GESTIONNAIRE', 'ADMIN')],
        loadComponent: () => import('./features/contracts/contracts').then((m) => m.Contracts),
      },
      {
        path: 'contrats/:id',
        title: 'Contrat',
        loadComponent: () =>
          import('./features/contracts/contract-detail').then((m) => m.ContractDetail),
      },
      {
        path: 'garanties',
        title: 'Garanties',
        loadComponent: () => import('./features/guarantees/guarantees').then((m) => m.Guarantees),
      },
      {
        path: 'destinations',
        title: 'Destinations',
        canActivate: [authGuard('GESTIONNAIRE', 'ADMIN')],
        loadComponent: () =>
          import('./features/destinations/destinations').then((m) => m.Destinations),
      },
      {
        path: 'reclamations',
        title: 'Réclamations',
        loadComponent: () => import('./features/claims/claims').then((m) => m.Claims),
      },
      {
        path: 'reclamations/nouvelle',
        title: 'Déclarer un sinistre',
        canActivate: [authGuard('CLIENT')],
        loadComponent: () => import('./features/claims/new-claim').then((m) => m.NewClaimPage),
      },
      {
        path: 'reclamations/:id',
        title: 'Réclamation',
        loadComponent: () => import('./features/claims/claim-detail').then((m) => m.ClaimDetail),
      },
      {
        path: 'indemnisations',
        title: 'Indemnisations',
        loadComponent: () =>
          import('./features/compensations/compensations').then((m) => m.Compensations),
      },
      {
        path: 'intelligence-artificielle',
        title: 'Intelligence artificielle',
        canActivate: [authGuard('AGENT', 'GESTIONNAIRE', 'ADMIN')],
        loadComponent: () => import('./features/admin/assessments').then((m) => m.Assessments),
      },
      {
        path: 'services',
        title: 'État des services',
        canActivate: [authGuard('ADMIN')],
        loadComponent: () => import('./features/admin/services').then((m) => m.ServicesPage),
      },
      {
        path: 'acces-refuse',
        title: 'Accès refusé',
        loadComponent: () => import('./features/home/message').then((m) => m.Message),
        data: {
          heading: 'Cette page n’est pas ouverte à votre rôle',
          text: 'Si vous en avez besoin, demandez à un administrateur de modifier votre rôle dans Keycloak.',
        },
      },
      {
        path: '**',
        title: 'Page introuvable',
        loadComponent: () => import('./features/home/message').then((m) => m.Message),
        data: {
          heading: 'Cette page n’existe pas',
          text: 'Le lien est peut-être incomplet, ou la page a été déplacée.',
        },
      },
    ],
  },
];
