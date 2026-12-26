import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { catchError, forkJoin, map, of } from 'rxjs';
import { query } from '../../core/api/query';
import { Label } from '../../core/labels';
import { environment } from '../../../environments/environment';
import { Badge } from '../../shared/badge';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';

const UP: Label = { text: 'Disponible', tone: 'success', icon: 'check' };
const DOWN: Label = { text: 'Ne répond pas', tone: 'danger', icon: 'alert' };

/** Chaque service expose une adresse publique de test, appelée à travers la Gateway. */
const SERVICES = [
  { name: 'Gateway', role: 'Point d’entrée unique', path: '/actuator/health' },
  { name: 'Assurance (MS1)', role: 'Contrats et garanties', path: '/api/assurance/assurance/test' },
  { name: 'Voyage (MS2)', role: 'Voyages et destinations', path: '/api/voyage/voyage/test' },
  {
    name: 'Réclamations (MS3)',
    role: 'Déclarations et suivi',
    path: '/api/reclamation/claims/test',
  },
  {
    name: 'Indemnisation (MS4)',
    role: 'Calcul et versement',
    path: '/api/indemnisation/config-check',
  },
  { name: 'IA (MS5)', role: 'Score de risque', path: '/api/ai/health' },
];

@Component({
  selector: 'app-services',
  imports: [Badge, Icon, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>État des services</h1>
          <p>Un appel de test est envoyé à chaque microservice à travers la Gateway.</p>
        </div>
        <button
          class="btn"
          type="button"
          [disabled]="services.loading()"
          (click)="services.reload()"
        >
          {{ services.loading() ? 'Vérification…' : 'Vérifier de nouveau' }}
        </button>
      </div>

      <app-load-state [queries]="[services]" />

      @if (services.loaded()) {
        <ul class="dossiers">
          @for (service of services.data(); track service.name) {
            <li class="dossier">
              <div>
                <h2>{{ service.name }}</h2>
                <p class="muted">{{ service.role }}</p>
              </div>
              <app-badge [label]="service.up ? up : down" />
            </li>
          }
        </ul>
      }

      <section class="panel stack-tight">
        <h2>Utilisateurs et rôles</h2>
        <p class="muted">Les comptes sont gérés dans la console d’administration de Keycloak.</p>
        <div>
          <a class="btn quiet" [href]="keycloakConsole" target="_blank" rel="noopener">
            Ouvrir Keycloak<app-icon name="external" [size]="18" />
          </a>
        </div>
      </section>
    </div>
  `,
})
export class ServicesPage {
  private readonly http = inject(HttpClient);

  protected readonly up = UP;
  protected readonly down = DOWN;
  protected readonly keycloakConsole = `${environment.keycloak.url}/admin/`;
  protected readonly services = query(() => this.check(), []);

  private check() {
    return forkJoin(
      SERVICES.map((service) =>
        this.http.get(environment.apiUrl + service.path, { responseType: 'text' }).pipe(
          map(() => ({ ...service, up: true })),
          catchError(() => of({ ...service, up: false })),
        ),
      ),
    );
  }
}
