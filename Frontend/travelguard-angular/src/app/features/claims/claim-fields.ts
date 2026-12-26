import { formatDate } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';
import { CLAIM_TYPE } from '../../core/labels';
import { Claim, ClaimType, Contract } from '../../core/models';
import { FieldError } from '../../shared/field-error';
import { TndPipe } from '../../shared/tnd.pipe';
import { coverageRules, coveredTypes, incidentPeriod, limitFor } from './coverage';

/** Formulaire commun à la déclaration et à la modification d'une réclamation. */
export function claimForm(contract: () => Contract | null) {
  const fb = inject(NonNullableFormBuilder);
  return fb.group(
    {
      claimType: fb.control<ClaimType | ''>('', Validators.required),
      incidentDate: ['', Validators.required],
      requestedAmount: fb.control<number | null>(null, [Validators.required, Validators.min(0.01)]),
      description: [''],
    },
    { validators: coverageRules(contract) },
  );
}

export type ClaimForm = ReturnType<typeof claimForm>;

export function claimValue(form: ClaimForm) {
  const value = form.getRawValue();
  return {
    claimType: value.claimType as ClaimType,
    incidentDate: value.incidentDate,
    requestedAmount: value.requestedAmount!,
    description: value.description.trim(),
  };
}

export function fillClaim(form: ClaimForm, claim: Claim): void {
  form.reset({
    claimType: claim.claimType,
    incidentDate: claim.incidentDate,
    requestedAmount: claim.requestedAmount,
    description: claim.description ?? '',
  });
}

@Component({
  selector: 'app-claim-fields',
  imports: [ReactiveFormsModule, FieldError, TndPipe],
  template: `
    <div class="form" [formGroup]="form()">
      <fieldset class="field">
        <legend>Que s’est-il passé ?</legend>
        <div class="choices">
          @for (type of types(); track type) {
            <label class="choice">
              <input type="radio" formControlName="claimType" [value]="type" />
              <span>
                <strong>{{ labels[type] }}</strong>
                <span class="muted small">Jusqu’à {{ limit(type) | tnd }}</span>
              </span>
            </label>
          }
        </div>
        <app-field-error
          [control]="form().controls.claimType"
          [messages]="{ required: 'Choisissez un type de sinistre.' }"
        />
      </fieldset>

      <div class="form-row">
        <div class="field">
          <label for="incident">Date du sinistre</label>
          <input
            id="incident"
            type="date"
            formControlName="incidentDate"
            aria-describedby="incident-hint incident-error"
          />
          <span class="hint" id="incident-hint">{{ periodHint() }}</span>
          <span id="incident-error">
            <app-field-error [control]="form().controls.incidentDate" />
            @if (rule('incidentDate'); as message) {
              <span class="invalid">{{ message }}</span>
            }
          </span>
        </div>
        <div class="field">
          <label for="amount">Montant demandé (TND)</label>
          <input
            id="amount"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            formControlName="requestedAmount"
            aria-describedby="amount-hint amount-error"
          />
          <span class="hint" id="amount-hint">Ce que vous avez réellement payé ou perdu.</span>
          <span id="amount-error">
            <app-field-error
              [control]="form().controls.requestedAmount"
              [messages]="{ min: 'Indiquez un montant supérieur à 0.' }"
            />
            @if (rule('requestedAmount'); as message) {
              <span class="invalid">{{ message }}</span>
            }
          </span>
        </div>
      </div>

      <div class="field">
        <label for="story">Description <span class="muted">(facultatif)</span></label>
        <textarea
          id="story"
          formControlName="description"
          rows="4"
          aria-describedby="story-hint"
        ></textarea>
        <span class="hint" id="story-hint">
          Où, quand et comment : ces détails aident le gestionnaire à décider plus vite.
        </span>
      </div>
    </div>
  `,
  styles: `
    .choices {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 12px;
    }
    .choice {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 14px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius);
      font-weight: 400;
      cursor: pointer;
    }
    .choice:has(input:checked) {
      border-color: var(--teal);
      background: var(--teal-soft);
      box-shadow: inset 0 0 0 1px var(--teal);
    }
    .choice input {
      width: 18px;
      height: 18px;
      margin: 3px 0 0;
      accent-color: var(--teal);
    }
    .choice strong,
    .choice strong + span {
      display: block;
    }
  `,
})
export class ClaimFields {
  readonly form = input.required<ClaimForm>();
  readonly contract = input.required<Contract>();

  protected readonly labels = CLAIM_TYPE;
  protected readonly types = computed(() => coveredTypes(this.contract()));

  private readonly change = toSignal(
    toObservable(this.form).pipe(switchMap((form: FormGroup) => form.events.pipe(startWith(null)))),
  );

  protected readonly periodHint = computed(() => {
    this.change();
    const contract = this.contract();
    const type = this.form().getRawValue().claimType;
    const { min, max } = incidentPeriod(contract, type || 'MEDICAL_EXPENSES');
    const format = (value: string) => formatDate(value, 'd MMM y', 'fr');
    if (min && min > max) return `Votre voyage commence le ${format(min)}.`;
    if (min === max) return `Seule date possible : le ${format(max)}.`;
    return min
      ? `Entre le ${format(min)} et le ${format(max)}.`
      : `Au plus tard le ${format(max)}.`;
  });

  protected limit(type: ClaimType): number {
    return limitFor(this.contract(), type);
  }

  protected rule(field: 'incidentDate' | 'requestedAmount'): string | null {
    this.change();
    return this.form().controls[field].touched ? (this.form().errors?.[field] ?? null) : null;
  }
}
