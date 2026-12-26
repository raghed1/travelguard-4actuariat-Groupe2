import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { AuthService } from '../../core/auth/auth.service';
import { CONTRACT_STATUS } from '../../core/labels';
import { Badge } from '../../shared/badge';
import { Empty } from '../../shared/empty';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';
import { ContractForm } from './contract-form';

@Component({
  selector: 'app-contracts',
  imports: [RouterLink, DatePipe, TndPipe, Badge, Empty, LoadState, ContractForm],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>{{ auth.isStaff() ? 'Contrats' : 'Mes contrats' }}</h1>
          <p>
            {{
              auth.isStaff()
                ? 'Un contrat couvre un seul voyage. Il doit être actif pour accepter une réclamation.'
                : 'Chaque contrat couvre un voyage et indique vos garanties.'
            }}
          </p>
        </div>
        @if (auth.isManager()) {
          <button class="btn primary" type="button" (click)="creating.set(true)">
            Créer un contrat
          </button>
        }
      </div>

      <app-load-state [queries]="[contracts]" />

      @if (isReady()) {
        <ul class="dossiers">
          @for (contract of sorted(); track contract.id) {
            <li>
              <a class="dossier" [routerLink]="['/contrats', contract.id]">
                <div>
                  <h2>{{ contract.destination }}</h2>
                  <p class="muted">
                    {{ contract.contractNumber }}, du {{ contract.startDate | date: 'd MMM' }} au
                    {{ contract.endDate | date: 'd MMM y' }}
                  </p>
                </div>
                <div class="row">
                  <span class="muted num">Prime {{ contract.premium | tnd }}</span>
                  <app-badge [label]="status[contract.status]" />
                </div>
              </a>
            </li>
          } @empty {
            <app-empty title="Aucun contrat">
              {{
                auth.isStaff()
                  ? 'Créez un contrat à partir d’un voyage enregistré par un client.'
                  : 'Votre premier contrat apparaîtra ici quand un gestionnaire l’aura préparé pour un de vos voyages.'
              }}
            </app-empty>
          }
        </ul>
      }
    </div>

    @if (creating()) {
      <app-contract-form (closed)="creating.set(false)" />
    }
  `,
})
export class Contracts {
  protected readonly auth = inject(AuthService);
  private readonly assurance = inject(AssuranceService);

  protected readonly status = CONTRACT_STATUS;
  protected readonly creating = signal(false);
  protected readonly contracts = query(
    () => (this.auth.isStaff() ? this.assurance.allContracts() : this.assurance.myContracts()),
    [],
  );
  protected readonly isReady = ready(this.contracts);
  protected readonly sorted = computed(() =>
    [...this.contracts.data()].sort((a, b) => b.id - a.id),
  );
}
