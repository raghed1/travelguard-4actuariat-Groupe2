import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { query } from '../../core/api/query';
import { ReclamationService } from '../../core/api/reclamation.service';
import { CLAIM_STATUS, CLAIM_TYPE, entries, RISK_LEVEL } from '../../core/labels';
import { Badge } from '../../shared/badge';
import { ClientRefPipe } from '../../shared/client-ref.pipe';
import { Empty } from '../../shared/empty';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';

/** File des réclamations. Les filtres sont dans l'URL : ils survivent au retour en arrière. */
@Component({
  selector: 'app-claim-queue',
  imports: [RouterLink, DatePipe, TndPipe, ClientRefPipe, Badge, Empty, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Réclamations</h1>
          <p>Le niveau de risque est une aide calculée par l’IA. La décision reste humaine.</p>
        </div>
      </div>

      <div class="row filters">
        <div class="field">
          <label for="status">Statut</label>
          <select id="status" #status (change)="filter({ statut: status.value || null })">
            <option value="" [selected]="!statusFilter()">Tous</option>
            @for (option of statuses; track option[0]) {
              <option [value]="option[0]" [selected]="option[0] === statusFilter()">
                {{ option[1].text }}
              </option>
            }
          </select>
        </div>
        <div class="field">
          <label for="risk">Risque</label>
          <select id="risk" #risk (change)="filter({ risque: risk.value || null })">
            <option value="" [selected]="!riskFilter()">Tous</option>
            @for (option of risks; track option[0]) {
              <option [value]="option[0]" [selected]="option[0] === riskFilter()">
                {{ option[1].text }}
              </option>
            }
          </select>
        </div>
      </div>

      <app-load-state [queries]="[claims]" />

      @if (isReady()) {
        @if (rows().length === 0) {
          <app-empty
            [title]="
              claims.data().length === 0 ? 'Aucune réclamation' : 'Aucun résultat pour ces filtres'
            "
          >
            {{
              claims.data().length === 0
                ? 'Les réclamations des clients apparaîtront ici.'
                : 'Choisissez un autre statut ou un autre niveau de risque.'
            }}
          </app-empty>
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">Réclamation</th>
                  <th scope="col">Client</th>
                  <th scope="col">Déposée le</th>
                  <th scope="col" class="right">Montant</th>
                  <th scope="col">Risque</th>
                  <th scope="col">Statut</th>
                </tr>
              </thead>
              <tbody>
                @for (claim of rows(); track claim.id) {
                  <tr>
                    <td>
                      <a [routerLink]="['/reclamations', claim.id]">
                        N° {{ claim.id }}, {{ types[claim.claimType] }}
                      </a>
                    </td>
                    <td class="num" [title]="claim.clientId">{{ claim.clientId | clientRef }}</td>
                    <td class="num">{{ claim.createdAt | date: 'd MMM y' }}</td>
                    <td class="right num">{{ claim.requestedAmount | tnd }}</td>
                    <td>
                      @if (claim.riskLevel) {
                        <app-badge [label]="riskLevel[claim.riskLevel]" />
                      } @else {
                        <span class="muted">En attente</span>
                      }
                    </td>
                    <td><app-badge [label]="claimStatus[claim.status]" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .filters .field {
      min-width: 180px;
    }
  `,
})
export class ClaimQueue {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly reclamation = inject(ReclamationService);

  protected readonly types = CLAIM_TYPE;
  protected readonly claimStatus = CLAIM_STATUS;
  protected readonly riskLevel = RISK_LEVEL;
  protected readonly statuses = entries(CLAIM_STATUS);
  protected readonly risks = entries(RISK_LEVEL);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly statusFilter = computed(() => this.params().get('statut'));
  protected readonly riskFilter = computed(() => this.params().get('risque'));

  protected readonly claims = query(() => this.reclamation.allClaims(), []);
  protected readonly isReady = ready(this.claims);
  protected readonly rows = computed(() =>
    this.claims
      .data()
      .filter(
        (claim) =>
          (!this.statusFilter() || claim.status === this.statusFilter()) &&
          (!this.riskFilter() || claim.riskLevel === this.riskFilter()),
      )
      .sort((a, b) => b.id - a.id),
  );

  protected filter(queryParams: Record<string, string | null>): void {
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
