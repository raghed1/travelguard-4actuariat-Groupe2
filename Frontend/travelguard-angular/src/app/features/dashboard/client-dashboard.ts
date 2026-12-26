import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AssuranceService } from '../../core/api/assurance.service';
import { IndemnisationService } from '../../core/api/indemnisation.service';
import { query } from '../../core/api/query';
import { ReclamationService } from '../../core/api/reclamation.service';
import { VoyageService } from '../../core/api/voyage.service';
import { AuthService } from '../../core/auth/auth.service';
import { today } from '../../core/dates';
import { CLAIM_TYPE, CONTRACT_STATUS } from '../../core/labels';
import { Badge } from '../../shared/badge';
import { Empty } from '../../shared/empty';
import { LoadState, ready, settled } from '../../shared/load-state';
import { RouteLine } from '../../shared/route-line';
import { TndPipe } from '../../shared/tnd.pipe';
import { claimStops } from '../claims/claim-stops';

@Component({
  selector: 'app-client-dashboard',
  imports: [RouterLink, DatePipe, TndPipe, LoadState, Empty, Badge, RouteLine],
  template: `
    <div class="stack">
      <div class="page-head">
        <h1>Bonjour {{ auth.user()?.name }}</h1>
        @if (canDeclare()) {
          <a class="btn primary" routerLink="/reclamations/nouvelle">Déclarer un sinistre</a>
        }
      </div>

      <app-load-state [queries]="[travels, contracts, claims, compensations]" />

      @if (isReady()) {
        @if (travels.data().length === 0) {
          <app-empty title="Commencez par enregistrer votre voyage">
            Un gestionnaire préparera ensuite votre contrat. Une fois le contrat actif, vous pourrez
            déclarer un sinistre ici.
            <a action class="btn primary" routerLink="/voyages" [queryParams]="{ ajouter: 1 }">
              Ajouter un voyage
            </a>
          </app-empty>
        }

        @if (openClaims().length > 0) {
          <section class="stack-tight" aria-labelledby="suivi">
            <h2 id="suivi">Réclamations en cours</h2>
            @for (claim of openClaims(); track claim.id) {
              <article class="panel stack">
                <div class="row spread">
                  <h3>
                    <a [routerLink]="['/reclamations', claim.id]">
                      {{ types[claim.claimType] }}, réclamation n° {{ claim.id }}
                    </a>
                  </h3>
                  <span class="num">{{ claim.requestedAmount | tnd }} demandés</span>
                </div>
                <app-route-line [stops]="claim.stops" />
              </article>
            }
          </section>
        }

        @if (upcoming().length > 0) {
          <section class="stack-tight" aria-labelledby="voyages">
            <h2 id="voyages">Voyages en cours et à venir</h2>
            <ul class="dossiers">
              @for (travel of upcoming(); track travel.id) {
                <li class="dossier">
                  <div>
                    <h3>{{ travel.destination.city }}, {{ travel.destination.country }}</h3>
                    <p class="muted num">
                      {{ travel.departureDate | date: 'd MMM' }} au
                      {{ travel.returnDate | date: 'd MMM y' }}
                    </p>
                  </div>
                  @if (travel.contract; as contract) {
                    <div class="row">
                      <app-badge [label]="contractStatus[contract.status]" />
                      <a [routerLink]="['/contrats', contract.id]">Voir le contrat</a>
                    </div>
                  } @else {
                    <span class="muted">Contrat en attente d’un gestionnaire</span>
                  }
                </li>
              }
            </ul>
          </section>
        } @else if (travels.data().length > 0 && openClaims().length === 0) {
          <app-empty title="Rien à suivre pour le moment">
            Vos voyages sont terminés et aucune réclamation n’est en cours.
            <a action class="btn" routerLink="/voyages" [queryParams]="{ ajouter: 1 }">
              Ajouter un voyage
            </a>
          </app-empty>
        }
      }
    </div>
  `,
})
export class ClientDashboard {
  protected readonly auth = inject(AuthService);
  private readonly voyage = inject(VoyageService);
  private readonly assurance = inject(AssuranceService);
  private readonly reclamation = inject(ReclamationService);
  private readonly indemnisation = inject(IndemnisationService);

  protected readonly types = CLAIM_TYPE;
  protected readonly contractStatus = CONTRACT_STATUS;

  protected readonly travels = query(() => this.voyage.myTravels(), []);
  protected readonly contracts = query(() => this.assurance.myContracts(), []);
  protected readonly claims = query(() => this.reclamation.claimsOf(this.auth.user()!.id), []);
  protected readonly compensations = query(() => this.indemnisation.mine(), []);
  private readonly essential = ready(this.travels, this.contracts, this.claims);
  private readonly payouts = settled(this.compensations);
  /** Une panne de MS4 ne cache ni les voyages ni les réclamations. */
  protected readonly isReady = computed(() => this.essential() && this.payouts());

  protected readonly canDeclare = computed(() =>
    this.contracts.data().some((contract) => contract.status === 'ACTIVE'),
  );

  protected readonly openClaims = computed(() =>
    this.claims
      .data()
      .map((claim) => ({
        ...claim,
        compensation: this.compensations.error()
          ? undefined
          : (this.compensations.data().find((item) => item.claimId === claim.id) ?? null),
      }))
      .filter(
        ({ status, compensation }) =>
          status !== 'REJECTED' && !['PAID', 'NO_PAYOUT'].includes(compensation?.status ?? ''),
      )
      .sort((a, b) => b.id - a.id)
      .map((claim) => ({ ...claim, stops: claimStops(claim, claim.compensation) })),
  );

  protected readonly upcoming = computed(() =>
    this.travels
      .data()
      .filter((travel) => travel.returnDate >= today() && travel.status !== 'CANCELLED')
      .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
      .map((travel) => ({
        ...travel,
        contract: this.contracts.data().find((contract) => contract.travelId === travel.id),
      })),
  );
}
