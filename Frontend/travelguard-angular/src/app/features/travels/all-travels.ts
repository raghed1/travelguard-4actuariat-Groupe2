import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { of, tap } from 'rxjs';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { VoyageService } from '../../core/api/voyage.service';
import { AuthService } from '../../core/auth/auth.service';
import { entries, TRAVEL_STATUS } from '../../core/labels';
import { Travel, TravelStatus } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ConfirmService } from '../../core/ui/confirm.service';
import { ClientRefPipe } from '../../shared/client-ref.pipe';
import { Empty } from '../../shared/empty';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';
import { ContractForm } from '../contracts/contract-form';

@Component({
  selector: 'app-all-travels',
  imports: [RouterLink, DatePipe, ClientRefPipe, Empty, Icon, LoadState, ContractForm],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Voyages</h1>
          <p>Les voyages enregistrés par les clients.</p>
        </div>
      </div>

      <app-load-state [queries]="[travels, contracts]" />

      @if (isReady()) {
        @if (rows().length === 0) {
          <app-empty title="Aucun voyage"
            >Les voyages apparaîtront ici dès qu’un client en ajoute un.</app-empty
          >
        } @else {
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th scope="col">Destination</th>
                  <th scope="col">Dates</th>
                  <th scope="col">Client</th>
                  <th scope="col">Statut</th>
                  @if (auth.isManager()) {
                    <th scope="col">Contrat</th>
                    <th scope="col"><span class="visually-hidden">Actions</span></th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (travel of rows(); track travel.id) {
                  <tr>
                    <td>{{ travel.destination.city }}, {{ travel.destination.country }}</td>
                    <td class="num">
                      {{ travel.departureDate | date: 'd MMM' }} au
                      {{ travel.returnDate | date: 'd MMM y' }}
                    </td>
                    <td class="num" [title]="travel.ownerSubject ?? ''">
                      {{ travel.ownerSubject | clientRef }}
                    </td>
                    <td>
                      <select
                        #status
                        class="input status"
                        [attr.aria-label]="'Statut du voyage vers ' + travel.destination.city"
                        [disabled]="action.busy()"
                        (change)="changeStatus(travel, status)"
                      >
                        @for (option of statuses; track option[0]) {
                          <option [value]="option[0]" [selected]="option[0] === travel.status">
                            {{ option[1].text }}
                          </option>
                        }
                      </select>
                    </td>
                    @if (auth.isManager()) {
                      <td>
                        @if (travel.contract; as contract) {
                          <a [routerLink]="['/contrats', contract.id]">{{
                            contract.contractNumber
                          }}</a>
                        } @else {
                          <button
                            class="btn quiet compact"
                            type="button"
                            (click)="contractFor.set(travel.id)"
                          >
                            Créer le contrat
                          </button>
                        }
                      </td>
                      <td>
                        <div class="actions">
                          @if (!travel.contract) {
                            <button
                              class="icon-btn"
                              type="button"
                              [attr.aria-label]="
                                'Supprimer le voyage vers ' + travel.destination.city
                              "
                              (click)="remove(travel)"
                            >
                              <app-icon name="trash" />
                            </button>
                          }
                        </div>
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>

    @if (contractFor(); as travelId) {
      <app-contract-form [travelId]="travelId" (closed)="contractFor.set(null)" />
    }
  `,
  styles: `
    .status {
      min-width: 128px;
      min-height: 38px;
      padding-block: 4px;
    }
  `,
})
export class AllTravels {
  protected readonly auth = inject(AuthService);
  private readonly voyage = inject(VoyageService);
  private readonly assurance = inject(AssuranceService);
  private readonly confirm = inject(ConfirmService);

  protected readonly statuses = entries(TRAVEL_STATUS);
  protected readonly action = actions();
  protected readonly contractFor = signal<number | null>(null);

  protected readonly travels = query(() => this.voyage.allTravels(), []);
  protected readonly contracts = query(
    () => (this.auth.isManager() ? this.assurance.allContracts() : of([])),
    [],
  );
  protected readonly isReady = ready(this.travels, this.contracts);

  protected readonly rows = computed(() =>
    this.travels
      .data()
      .map((travel) => ({
        ...travel,
        contract: this.contracts.data().find((contract) => contract.travelId === travel.id),
      }))
      .sort((a, b) => b.id - a.id),
  );

  protected changeStatus(travel: Travel, select: HTMLSelectElement): void {
    const status = select.value as TravelStatus;
    this.action.run(
      this.voyage.changeStatus(travel.id, status).pipe(
        // En cas d'échec, la liste revient au statut enregistré
        tap({ error: () => (select.value = travel.status) }),
      ),
      `Voyage vers ${travel.destination.city} : ${TRAVEL_STATUS[status].text.toLowerCase()}.`,
      () => this.travels.reload(),
    );
  }

  protected remove(travel: Travel): void {
    this.confirm.ask({
      title: 'Supprimer ce voyage ?',
      text: `Le voyage vers ${travel.destination.city} sera supprimé définitivement. Le client ne le verra plus.`,
      action: 'Supprimer le voyage',
      proceed: () =>
        this.action.run(this.voyage.deleteTravel(travel.id), 'Voyage supprimé.', () =>
          this.travels.reload(),
        ),
    });
  }
}
