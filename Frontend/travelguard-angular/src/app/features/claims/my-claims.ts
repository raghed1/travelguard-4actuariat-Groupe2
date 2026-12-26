import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { query } from '../../core/api/query';
import { ReclamationService } from '../../core/api/reclamation.service';
import { AuthService } from '../../core/auth/auth.service';
import { CLAIM_STATUS, CLAIM_TYPE } from '../../core/labels';
import { Badge } from '../../shared/badge';
import { Empty } from '../../shared/empty';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';

@Component({
  selector: 'app-my-claims',
  imports: [RouterLink, DatePipe, TndPipe, Badge, Empty, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Mes réclamations</h1>
          <p>Ouvrez une réclamation pour suivre son avancement ou ajouter un justificatif.</p>
        </div>
        <a class="btn primary" routerLink="/reclamations/nouvelle">Déclarer un sinistre</a>
      </div>

      <app-load-state [queries]="[claims]" />

      @if (isReady()) {
        <ul class="dossiers">
          @for (claim of sorted(); track claim.id) {
            <li>
              <a class="dossier" [routerLink]="['/reclamations', claim.id]">
                <div>
                  <h2>{{ types[claim.claimType] }}</h2>
                  <p class="muted">
                    Réclamation n° {{ claim.id }}, sinistre du
                    {{ claim.incidentDate | date: 'd MMM y' }}
                  </p>
                </div>
                <div class="row">
                  <span class="num">{{ claim.requestedAmount | tnd }}</span>
                  <app-badge [label]="status[claim.status]" />
                </div>
              </a>
            </li>
          } @empty {
            <app-empty title="Aucune réclamation">
              Si un imprévu survient pendant un voyage assuré, déclarez-le ici.
            </app-empty>
          }
        </ul>
      }
    </div>
  `,
})
export class MyClaims {
  private readonly auth = inject(AuthService);
  private readonly reclamation = inject(ReclamationService);

  protected readonly types = CLAIM_TYPE;
  protected readonly status = CLAIM_STATUS;
  protected readonly claims = query(() => this.reclamation.claimsOf(this.auth.user()!.id), []);
  protected readonly isReady = ready(this.claims);
  protected readonly sorted = computed(() => [...this.claims.data()].sort((a, b) => b.id - a.id));
}
