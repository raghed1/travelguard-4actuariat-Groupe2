import { Component, computed, inject } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { of } from 'rxjs';
import { AssuranceService } from '../../core/api/assurance.service';
import { IndemnisationService } from '../../core/api/indemnisation.service';
import { query } from '../../core/api/query';
import { ReclamationService } from '../../core/api/reclamation.service';
import { VoyageService } from '../../core/api/voyage.service';
import { AuthService } from '../../core/auth/auth.service';
import { Icon } from '../../shared/icon';
import { LoadState, ready, settled } from '../../shared/load-state';

interface Task {
  count: number;
  /** Texte au singulier et au pluriel. */
  text: [string, string];
  path: string;
  params?: Params;
  urgent?: boolean;
}

/** Liste de travail du personnel : ce qui attend une action, et où aller la faire. */
@Component({
  selector: 'app-staff-dashboard',
  imports: [RouterLink, Icon, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Bonjour {{ auth.user()?.name }}</h1>
          XX
        </div>
      </div>

      <app-load-state [queries]="[claims, compensations, travels, contracts]" />

      @if (isReady()) {
        <ul class="tasks">
          @for (task of tasks(); track task.text[0]) {
            <li>
              <a
                [routerLink]="task.path"
                [queryParams]="task.params"
                [class.none]="task.count === 0"
                [class.urgent]="task.urgent && task.count > 0"
              >
                <strong class="num">{{ task.count }}</strong>
                <span>{{ task.text[task.count > 1 ? 1 : 0] }}</span>
                <app-icon name="arrow" />
              </a>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .tasks {
      overflow: hidden;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius-panel);
    }
    li + li {
      border-top: 1px solid var(--line);
    }
    a {
      display: grid;
      grid-template-columns: 64px minmax(0, 1fr) auto;
      align-items: center;
      gap: 16px;
      padding: 18px 24px;
      color: var(--night);
      text-decoration: none;
    }
    a:hover {
      background: #fdfbf8;
    }
    a:hover span {
      text-decoration: underline;
      text-underline-offset: 4px;
    }
    a:focus-visible {
      outline-offset: -3px;
    }
    strong {
      font-size: 2rem;
      line-height: 1;
      color: var(--teal-dark);
    }
    span {
      font-size: 1.0625rem;
      font-weight: 550;
    }
    .urgent strong {
      color: var(--red);
    }
    .none strong,
    .none span {
      color: var(--slate);
      font-weight: 450;
    }
    app-icon {
      color: var(--slate);
    }
    @media (max-width: 600px) {
      a {
        grid-template-columns: 40px minmax(0, 1fr) auto;
        padding: 16px;
      }
      strong {
        font-size: 1.5rem;
      }
    }
  `,
})
export class StaffDashboard {
  protected readonly auth = inject(AuthService);
  private readonly reclamation = inject(ReclamationService);
  private readonly indemnisation = inject(IndemnisationService);
  private readonly voyage = inject(VoyageService);
  private readonly assurance = inject(AssuranceService);

  protected readonly claims = query(() => this.reclamation.allClaims(), []);
  protected readonly compensations = query(() => this.indemnisation.all(), []);
  protected readonly travels = query(() => this.voyage.allTravels(), []);
  /** MS1 réserve la liste des contrats au gestionnaire et à l'administrateur. */
  protected readonly contracts = query(
    () => (this.auth.isManager() ? this.assurance.allContracts() : of([])),
    [],
  );
  protected readonly isReady = settled(
    this.claims,
    this.compensations,
    this.travels,
    this.contracts,
  );

  protected readonly allLoaded = ready(
    this.claims,
    this.compensations,
    this.travels,
    this.contracts,
  );

  /** Une ligne n'apparaît que si son service a répondu : un zéro affiché est un vrai zéro. */
  protected readonly tasks = computed<Task[]>(() => [
    ...(this.claims.loaded() ? this.claimTasks() : []),
    ...(this.compensations.loaded() ? this.compensationTasks() : []),
    ...(this.auth.isManager() && this.travels.loaded() && this.contracts.loaded()
      ? this.contractTasks()
      : []),
  ]);

  protected readonly total = computed(() =>
    this.tasks().reduce((sum, { count }) => sum + count, 0),
  );

  private claimTasks(): Task[] {
    const claims = this.claims.data();
    const open = claims.filter(({ status }) => status === 'SUBMITTED' || status === 'IN_REVIEW');
    return [
      {
        count: open.filter(({ riskLevel }) => riskLevel === 'HIGH').length,
        text: ['réclamation ouverte à risque élevé', 'réclamations ouvertes à risque élevé'],
        path: '/reclamations',
        params: { risque: 'HIGH' },
        urgent: true,
      },
      {
        count: claims.filter(({ status }) => status === 'SUBMITTED').length,
        text: ['réclamation déposée, à examiner', 'réclamations déposées, à examiner'],
        path: '/reclamations',
        params: { statut: 'SUBMITTED' },
      },
      {
        count: claims.filter(({ status }) => status === 'IN_REVIEW').length,
        text: ['réclamation en examen, à décider', 'réclamations en examen, à décider'],
        path: '/reclamations',
        params: { statut: 'IN_REVIEW' },
      },
    ];
  }

  private compensationTasks(): Task[] {
    const compensations = this.compensations.data();
    return [
      {
        count: compensations.filter(({ status }) => status === 'PENDING').length,
        text: ['indemnisation à calculer', 'indemnisations à calculer'],
        path: '/indemnisations',
      },
      {
        count: compensations.filter(({ status }) => status === 'CALCULATED').length,
        text: ['indemnisation à verser', 'indemnisations à verser'],
        path: '/indemnisations',
      },
    ];
  }

  private contractTasks(): Task[] {
    const contracts = this.contracts.data();
    const insured = new Set(contracts.map(({ travelId }) => travelId));
    return [
      {
        count: this.travels
          .data()
          .filter(({ id, status }) => !insured.has(id) && status !== 'CANCELLED').length,
        text: ['voyage sans contrat', 'voyages sans contrat'],
        path: '/voyages',
      },
      {
        count: contracts.filter(({ status }) => status === 'DRAFT').length,
        text: ['contrat à compléter et activer', 'contrats à compléter et activer'],
        path: '/contrats',
      },
    ];
  }
}
