import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { VoyageService } from '../../core/api/voyage.service';
import { CONTRACT_STATUS, TRAVEL_STATUS } from '../../core/labels';
import { Badge } from '../../shared/badge';
import { Empty } from '../../shared/empty';
import { LoadState, ready } from '../../shared/load-state';
import { TravelForm } from './travel-form';

@Component({
  selector: 'app-my-travels',
  imports: [RouterLink, DatePipe, Badge, Empty, LoadState, TravelForm],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Mes voyages</h1>
          <p>Un gestionnaire prépare un contrat pour chaque voyage que vous enregistrez.</p>
        </div>
        @if (isReady() && trips().length > 0) {
          <button class="btn primary" type="button" (click)="adding.set(true)">
            Ajouter un voyage
          </button>
        }
      </div>

      <app-load-state [queries]="[travels, contracts]" />

      @if (isReady()) {
        <ul class="stack-tight">
          @for (trip of trips(); track trip.id) {
            <li class="panel trip">
              <div class="row spread">
                <h2>{{ trip.destination.city }}, {{ trip.destination.country }}</h2>
                <app-badge [label]="travelStatus[trip.status]" />
              </div>

              <div class="leg">
                <div>
                  <span>Départ</span>
                  <strong>{{ trip.departureDate | date: 'd MMM y' }}</strong>
                </div>
                <i aria-hidden="true"></i>
                <div>
                  <span>Retour</span>
                  <strong>{{ trip.returnDate | date: 'd MMM y' }}</strong>
                </div>
              </div>

              <div class="row spread">
                @if (trip.contract; as contract) {
                  <div class="row">
                    <app-badge [label]="contractStatus[contract.status]" />
                    <a [routerLink]="['/contrats', contract.id]">
                      Contrat {{ contract.contractNumber }}
                    </a>
                  </div>
                  @if (contract.status === 'ACTIVE') {
                    <a
                      class="btn quiet compact"
                      routerLink="/reclamations/nouvelle"
                      [queryParams]="{ contrat: contract.id }"
                    >
                      Déclarer un sinistre
                    </a>
                  }
                } @else {
                  <span class="muted">Contrat en attente d’un gestionnaire</span>
                }
              </div>
            </li>
          } @empty {
            <app-empty title="Aucun voyage enregistré">
              Indiquez votre destination et vos dates pour qu’un gestionnaire prépare votre contrat.
              <button action class="btn primary" type="button" (click)="adding.set(true)">
                Ajouter un voyage
              </button>
            </app-empty>
          }
        </ul>
      }
    </div>

    @if (adding()) {
      <app-travel-form (closed)="adding.set(false)" (saved)="travels.reload()" />
    }
  `,
  styles: `
    .trip {
      display: grid;
      gap: 18px;
    }
    .leg {
      display: grid;
      grid-template-columns: auto minmax(40px, 1fr) auto;
      align-items: center;
      gap: 20px;
    }
    .leg span,
    .leg strong {
      display: block;
    }
    .leg span {
      color: var(--slate);
      font-size: 0.875rem;
    }
    .leg strong {
      font-size: 1.125rem;
      font-weight: 600;
    }
    .leg i {
      position: relative;
      border-top: 3px dotted var(--teal);
    }
    .leg i::before,
    .leg i::after {
      content: '';
      position: absolute;
      top: -8px;
      width: 13px;
      height: 13px;
      border-radius: 50%;
      background: var(--teal);
    }
    .leg i::before {
      left: 0;
    }
    .leg i::after {
      right: 0;
      background: var(--coral);
    }
  `,
})
export class MyTravels {
  private readonly voyage = inject(VoyageService);
  private readonly assurance = inject(AssuranceService);

  protected readonly travelStatus = TRAVEL_STATUS;
  protected readonly contractStatus = CONTRACT_STATUS;
  protected readonly adding = signal(inject(ActivatedRoute).snapshot.queryParamMap.has('ajouter'));

  protected readonly travels = query(() => this.voyage.myTravels(), []);
  protected readonly contracts = query(() => this.assurance.myContracts(), []);
  protected readonly isReady = ready(this.travels, this.contracts);

  protected readonly trips = computed(() =>
    this.travels
      .data()
      .map((travel) => ({
        ...travel,
        contract: this.contracts.data().find((contract) => contract.travelId === travel.id),
      }))
      .sort((a, b) => b.departureDate.localeCompare(a.departureDate)),
  );
}
