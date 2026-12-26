import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IndemnisationService } from '../../core/api/indemnisation.service';
import { query } from '../../core/api/query';
import { AuthService } from '../../core/auth/auth.service';
import { CLAIM_TYPE, COMPENSATION_STATUS } from '../../core/labels';
import { Compensation, CompensationStatus } from '../../core/models';
import { actions } from '../../core/ui/action';
import { filled } from '../../core/validators';
import { Badge } from '../../shared/badge';
import { Dialog } from '../../shared/dialog';
import { Empty } from '../../shared/empty';
import { FieldError } from '../../shared/field-error';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';

/** Ce qui attend une action passe en premier. */
const ORDER: CompensationStatus[] = ['PENDING', 'CALCULATED', 'PAID', 'NO_PAYOUT'];

@Component({
  selector: 'app-compensations',
  imports: [
    RouterLink,
    ReactiveFormsModule,
    DatePipe,
    TndPipe,
    Badge,
    Dialog,
    Empty,
    FieldError,
    LoadState,
  ],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>{{ auth.isStaff() ? 'Indemnisations' : 'Mes indemnisations' }}</h1>
          <p>
            {{
              auth.isStaff()
                ? 'Chaque réclamation approuvée arrive ici pour être calculée, puis versée.'
                : 'Le montant versé est le montant demandé, moins la franchise, dans la limite du plafond.'
            }}
          </p>
        </div>
      </div>

      <app-load-state [queries]="[compensations]" />

      @if (isReady()) {
        <ul class="stack-tight">
          @for (item of sorted(); track item.claimId) {
            <li class="panel stack">
              <div class="row spread">
                <div>
                  <h2>{{ types[item.claimType] }}</h2>
                  <a [routerLink]="['/reclamations', item.claimId]"
                    >Réclamation n° {{ item.claimId }}</a
                  >
                </div>
                <app-badge [label]="status[item.status]" />
              </div>

              @if (item.status === 'PENDING') {
                <p class="muted">
                  {{
                    auth.isStaff()
                      ? 'Le calcul applique la franchise et le plafond du contrat.'
                      : 'Votre réclamation est approuvée. Le montant est en cours de calcul.'
                  }}
                </p>
              } @else {
                <dl class="sum">
                  <div>
                    <dt>Demandé</dt>
                    <dd class="num">{{ item.requestedAmount | tnd }}</dd>
                  </div>
                  <div>
                    <dt>Franchise</dt>
                    <dd class="num">{{ item.deductible | tnd }}</dd>
                  </div>
                  <div>
                    <dt>Plafond</dt>
                    <dd class="num">{{ item.coverageLimit | tnd }}</dd>
                  </div>
                  <div class="total">
                    <dt>{{ item.status === 'PAID' ? 'Versé' : 'À verser' }}</dt>
                    <dd class="num">{{ item.approvedAmount | tnd }}</dd>
                  </div>
                </dl>
              }

              @if (item.status === 'PAID') {
                <p class="muted">
                  Versée le {{ item.paidAt | date: 'd MMMM y' }}, référence
                  {{ item.paymentReference }}
                </p>
              }

              @if (auth.isManager()) {
                @if (item.status === 'PENDING') {
                  <div>
                    <button
                      class="btn"
                      type="button"
                      [disabled]="action.busy()"
                      (click)="calculate(item)"
                    >
                      Calculer le montant
                    </button>
                  </div>
                } @else if (item.status === 'CALCULATED') {
                  <div>
                    <button class="btn" type="button" (click)="openPayment(item)">
                      Enregistrer le versement
                    </button>
                  </div>
                }
              }
            </li>
          } @empty {
            <app-empty title="Aucune indemnisation">
              {{
                auth.isStaff()
                  ? 'Une indemnisation est créée quand une réclamation est approuvée.'
                  : 'Quand une de vos réclamations sera approuvée, son remboursement apparaîtra ici.'
              }}
            </app-empty>
          }
        </ul>
      }
    </div>

    @if (paying(); as item) {
      <app-dialog title="Enregistrer le versement" (closed)="paying.set(null)">
        <form class="form" [formGroup]="form" (ngSubmit)="pay(item)">
          <p>
            Montant à verser : <strong class="num">{{ item.approvedAmount | tnd }}</strong>
          </p>
          <div class="field">
            <label for="reference">Référence du virement</label>
            <input
              id="reference"
              formControlName="reference"
              autocomplete="off"
              aria-describedby="reference-hint reference-error"
            />
            <span class="hint" id="reference-hint">
              TravelGuard enregistre la référence ; le virement se fait auprès de la banque.
            </span>
            <app-field-error id="reference-error" [control]="form.controls.reference" />
          </div>
          <div class="form-actions">
            <button class="btn quiet" type="button" (click)="paying.set(null)">Annuler</button>
            <button class="btn primary" type="submit" [disabled]="action.busy()">
              Enregistrer le versement
            </button>
          </div>
        </form>
      </app-dialog>
    }
  `,
  styles: `
    .sum {
      display: flex;
      flex-wrap: wrap;
      gap: 12px 40px;
      align-items: end;
    }
    dt {
      color: var(--slate);
      font-size: 0.875rem;
    }
    dd {
      font-weight: 550;
    }
    .total {
      margin-left: auto;
      text-align: right;
    }
    .total dd {
      font-size: 1.5rem;
      font-weight: 700;
      line-height: 1.2;
    }
    @media (max-width: 600px) {
      .total {
        margin-left: 0;
        text-align: left;
      }
    }
  `,
})
export class Compensations {
  protected readonly auth = inject(AuthService);
  private readonly indemnisation = inject(IndemnisationService);

  protected readonly types = CLAIM_TYPE;
  protected readonly status = COMPENSATION_STATUS;
  protected readonly action = actions();
  protected readonly paying = signal<Compensation | null>(null);

  protected readonly compensations = query(
    () => (this.auth.isStaff() ? this.indemnisation.all() : this.indemnisation.mine()),
    [],
  );
  protected readonly isReady = ready(this.compensations);
  protected readonly sorted = computed(() =>
    [...this.compensations.data()].sort(
      (a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.claimId - a.claimId,
    ),
  );

  protected readonly form = inject(NonNullableFormBuilder).group({ reference: ['', filled] });

  protected calculate(item: Compensation): void {
    this.action.run(this.indemnisation.calculate(item.claimId), 'Montant calculé.', () =>
      this.compensations.reload(),
    );
  }

  protected openPayment(item: Compensation): void {
    this.form.reset();
    this.paying.set(item);
  }

  protected pay(item: Compensation): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.action.run(
      this.indemnisation.pay(item.claimId, this.form.getRawValue().reference.trim()),
      'Versement enregistré.',
      () => {
        this.compensations.reload();
        this.paying.set(null);
      },
    );
  }
}
