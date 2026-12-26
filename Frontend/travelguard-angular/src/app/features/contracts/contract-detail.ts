import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { AuthService } from '../../core/auth/auth.service';
import { CONTRACT_STATUS, COVERAGE_TYPE } from '../../core/labels';
import { Contract, ContractGuarantee, Guarantee } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Badge } from '../../shared/badge';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';

@Component({
  selector: 'app-contract-detail',
  imports: [RouterLink, DatePipe, TndPipe, Badge, Icon, LoadState],
  template: `
    <div class="stack">
      <app-load-state [queries]="[contract, catalogue]" />

      @if (isReady() && contract.data(); as c) {
        <div class="page-head">
          <div>
            <h1>{{ c.destination }}</h1>
            <p>Contrat {{ c.contractNumber }}</p>
          </div>
          @if (!auth.isStaff() && c.status === 'ACTIVE') {
            <a
              class="btn primary"
              routerLink="/reclamations/nouvelle"
              [queryParams]="{ contrat: c.id }"
            >
              Déclarer un sinistre
            </a>
          }
          @if (editable()) {
            <button
              class="btn primary"
              type="button"
              [disabled]="action.busy() || c.contractGuarantees.length === 0"
              (click)="activate(c)"
            >
              Activer le contrat
            </button>
          }
        </div>

        <section class="panel">
          <dl class="facts">
            <div>
              <dt>Statut</dt>
              <dd><app-badge [label]="status[c.status]" /></dd>
            </div>
            <div>
              <dt>Période couverte</dt>
              <dd>{{ c.startDate | date: 'd MMM' }} au {{ c.endDate | date: 'd MMM y' }}</dd>
            </div>
            <div>
              <dt>Prime totale</dt>
              <dd class="num">{{ c.premium | tnd }}</dd>
            </div>
          </dl>
        </section>

        <section class="stack-tight" aria-labelledby="garanties">
          <h2 id="garanties">Garanties du contrat</h2>
          @if (c.contractGuarantees.length === 0) {
            <p class="muted">
              {{
                editable()
                  ? 'Ajoutez au moins une garantie du catalogue pour pouvoir activer le contrat.'
                  : 'Le gestionnaire n’a pas encore ajouté de garantie.'
              }}
            </p>
          } @else {
            <div class="table-wrap">
              <table class="table">
                <thead>
                  <tr>
                    <th scope="col">Garantie</th>
                    <th scope="col">Couvre</th>
                    <th scope="col" class="right">Plafond</th>
                    <th scope="col" class="right">Franchise</th>
                    <th scope="col" class="right">Prime</th>
                    @if (editable()) {
                      <th scope="col"><span class="visually-hidden">Actions</span></th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (line of c.contractGuarantees; track line.id) {
                    <tr>
                      <td>{{ line.guarantee.name }}</td>
                      <td>{{ coverage[line.guarantee.coverageType].text }}</td>
                      <td class="right num">{{ line.coverageLimit | tnd }}</td>
                      <td class="right num">{{ line.deductible | tnd }}</td>
                      <td class="right num">{{ line.premium | tnd }}</td>
                      @if (editable()) {
                        <td>
                          <div class="actions">
                            <button
                              class="icon-btn"
                              type="button"
                              [attr.aria-label]="'Retirer ' + line.guarantee.name"
                              [disabled]="action.busy()"
                              (click)="remove(line)"
                            >
                              <app-icon name="trash" />
                            </button>
                          </div>
                        </td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <p class="muted small">
              Le plafond est le montant maximum remboursé. La franchise est la part qui reste à la
              charge du client.
            </p>
          }
        </section>

        @if (editable()) {
          <section class="stack-tight" aria-labelledby="catalogue">
            <h2 id="catalogue">Ajouter depuis le catalogue</h2>
            <ul class="dossiers">
              @for (item of remaining(); track item.id) {
                <li class="dossier">
                  <div>
                    <h3>{{ item.name }}</h3>
                    <p class="muted">
                      {{ coverage[item.coverageType].text }}, plafond
                      {{ item.coverageLimit | tnd }}, prime {{ item.basePremium | tnd }}
                    </p>
                  </div>
                  <button
                    class="btn quiet compact"
                    type="button"
                    [attr.aria-label]="'Ajouter ' + item.name"
                    [disabled]="action.busy()"
                    (click)="add(item)"
                  >
                    <app-icon name="plus" [size]="18" />Ajouter
                  </button>
                </li>
              } @empty {
                <li class="dossier muted">
                  <span>
                    Aucune autre garantie dans le catalogue.
                    <a routerLink="/garanties">Gérer le catalogue</a>
                  </span>
                </li>
              }
            </ul>
          </section>

          <div>
            <button class="btn danger" type="button" [disabled]="action.busy()" (click)="delete(c)">
              Supprimer le contrat
            </button>
          </div>
        }
      }
    </div>
  `,
})
export class ContractDetail {
  protected readonly auth = inject(AuthService);
  private readonly assurance = inject(AssuranceService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly status = CONTRACT_STATUS;
  protected readonly coverage = COVERAGE_TYPE;
  protected readonly action = actions();

  protected readonly contract = query<Contract | null>(
    () => this.assurance.contract(this.id),
    null,
  );
  protected readonly catalogue = query(() => this.assurance.allGuarantees(), []);
  protected readonly isReady = ready(this.contract, this.catalogue);

  /** MS1 n'accepte de modifier un contrat qu'au statut DRAFT. */
  protected readonly editable = computed(
    () => this.auth.isManager() && this.contract.data()?.status === 'DRAFT',
  );
  protected readonly remaining = computed(() => {
    const used = new Set(this.contract.data()?.contractGuarantees.map((line) => line.guarantee.id));
    return this.catalogue.data().filter((item) => !used.has(item.id));
  });

  protected add(item: Guarantee): void {
    this.action.run(
      this.assurance.addGuarantee(this.id, item.id),
      `Garantie ajoutée : ${item.name}.`,
      () => this.contract.reload(),
    );
  }

  protected remove(line: ContractGuarantee): void {
    this.action.run(
      this.assurance.removeGuarantee(line.id),
      `Garantie retirée : ${line.guarantee.name}.`,
      () => this.contract.reload(),
    );
  }

  protected activate(contract: Contract): void {
    this.confirm.ask({
      title: 'Activer ce contrat ?',
      text: `Le client pourra déclarer un sinistre. Les garanties du contrat ${contract.contractNumber} ne seront plus modifiables.`,
      action: 'Activer le contrat',
      proceed: () =>
        this.action.run(this.assurance.finalizeContract(this.id), 'Contrat activé.', () =>
          this.contract.reload(),
        ),
    });
  }

  protected delete(contract: Contract): void {
    this.confirm.ask({
      title: 'Supprimer ce contrat ?',
      text: `Le contrat ${contract.contractNumber} et ses garanties seront supprimés définitivement.`,
      action: 'Supprimer le contrat',
      proceed: () =>
        this.action.run(this.assurance.deleteContract(this.id), 'Contrat supprimé.', () =>
          this.router.navigate(['/contrats']),
        ),
    });
  }
}
