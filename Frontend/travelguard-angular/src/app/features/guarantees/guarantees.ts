import { Component, inject, signal } from '@angular/core';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { AuthService } from '../../core/auth/auth.service';
import { COVERAGE_TYPE } from '../../core/labels';
import { Guarantee } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Empty } from '../../shared/empty';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';
import { TndPipe } from '../../shared/tnd.pipe';
import { GuaranteeForm } from './guarantee-form';

@Component({
  selector: 'app-guarantees',
  imports: [TndPipe, Empty, Icon, LoadState, GuaranteeForm],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Garanties</h1>
          <p>
            {{
              auth.isManager()
                ? 'Le catalogue utilisé pour composer les contrats. Un contrat déjà créé garde ses propres montants.'
                : 'Le catalogue des garanties. Celles qui vous couvrent sont indiquées dans votre contrat.'
            }}
          </p>
        </div>
        @if (auth.isManager()) {
          <button class="btn primary" type="button" (click)="editing.set('new')">
            Ajouter une garantie
          </button>
        }
      </div>

      <app-load-state [queries]="[guarantees]" />

      @if (isReady()) {
        <ul class="grid">
          @for (item of guarantees.data(); track item.id) {
            <li class="panel">
              <div class="row spread">
                <app-icon [name]="coverage[item.coverageType].icon" [size]="28" />
                @if (auth.isManager()) {
                  <div>
                    <button
                      class="icon-btn"
                      type="button"
                      [attr.aria-label]="'Modifier ' + item.name"
                      (click)="editing.set(item)"
                    >
                      <app-icon name="edit" />
                    </button>
                    <button
                      class="icon-btn"
                      type="button"
                      [attr.aria-label]="'Supprimer ' + item.name"
                      (click)="remove(item)"
                    >
                      <app-icon name="trash" />
                    </button>
                  </div>
                }
              </div>
              <div>
                <h2>{{ item.name }}</h2>
                <p class="muted">{{ item.description || coverage[item.coverageType].text }}</p>
              </div>
              <dl>
                <div>
                  <dt>Plafond</dt>
                  <dd class="num">{{ item.coverageLimit | tnd }}</dd>
                </div>
                <div>
                  <dt>Franchise</dt>
                  <dd class="num">{{ item.deductible | tnd }}</dd>
                </div>
                <div>
                  <dt>Prime</dt>
                  <dd class="num">{{ item.basePremium | tnd }}</dd>
                </div>
              </dl>
            </li>
          } @empty {
            <app-empty title="Le catalogue est vide">
              {{
                auth.isManager()
                  ? 'Ajoutez une première garantie pour pouvoir composer des contrats.'
                  : 'Aucune garantie n’est proposée pour le moment.'
              }}
            </app-empty>
          }
        </ul>
      }
    </div>

    @if (editing(); as target) {
      <app-guarantee-form
        [guarantee]="target === 'new' ? null : target"
        (closed)="editing.set(null)"
        (saved)="guarantees.reload()"
      />
    }
  `,
  styles: `
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 290px), 1fr));
      gap: 16px;
    }
    .panel {
      display: grid;
      align-content: start;
      gap: 14px;
    }
    .panel > .row > app-icon {
      color: var(--teal);
    }
    app-empty {
      grid-column: 1 / -1;
    }
    dl {
      display: grid;
      gap: 6px;
    }
    dl div {
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    dt {
      color: var(--slate);
    }
    dd {
      font-weight: 600;
    }
  `,
})
export class Guarantees {
  protected readonly auth = inject(AuthService);
  private readonly assurance = inject(AssuranceService);
  private readonly confirm = inject(ConfirmService);
  private readonly action = actions();

  protected readonly coverage = COVERAGE_TYPE;
  protected readonly editing = signal<Guarantee | 'new' | null>(null);
  protected readonly guarantees = query(() => this.assurance.allGuarantees(), []);
  protected readonly isReady = ready(this.guarantees);

  protected remove(item: Guarantee): void {
    this.confirm.ask({
      title: 'Supprimer cette garantie ?',
      text: `${item.name} sera retirée du catalogue. Une garantie déjà utilisée dans un contrat ne peut pas être supprimée.`,
      action: 'Supprimer la garantie',
      proceed: () =>
        this.action.run(this.assurance.deleteGuarantee(item.id), 'Garantie supprimée.', () =>
          this.guarantees.reload(),
        ),
    });
  }
}
