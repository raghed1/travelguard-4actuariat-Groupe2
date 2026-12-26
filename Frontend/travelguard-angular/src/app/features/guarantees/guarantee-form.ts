import { Component, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AssuranceService } from '../../core/api/assurance.service';
import { COVERAGE_TYPE, entries } from '../../core/labels';
import { CoverageType, Guarantee } from '../../core/models';
import { actions } from '../../core/ui/action';
import { filled } from '../../core/validators';
import { Dialog } from '../../shared/dialog';
import { FieldError } from '../../shared/field-error';

@Component({
  selector: 'app-guarantee-form',
  imports: [ReactiveFormsModule, Dialog, FieldError],
  template: `
    <app-dialog
      [title]="guarantee() ? 'Modifier la garantie' : 'Ajouter une garantie'"
      (closed)="closed.emit()"
    >
      <form class="form" [formGroup]="form" (ngSubmit)="save()">
        <div class="field">
          <label for="name">Nom</label>
          <input
            id="name"
            formControlName="name"
            autocomplete="off"
            aria-describedby="name-error"
          />
          <app-field-error id="name-error" [control]="form.controls.name" />
        </div>
        <div class="field">
          <label for="type">Sinistre couvert</label>
          <select id="type" formControlName="coverageType">
            @for (type of types; track type[0]) {
              <option [value]="type[0]">{{ type[1].text }}</option>
            }
          </select>
        </div>
        <div class="field">
          <label for="description">Description <span class="muted">(facultatif)</span></label>
          <textarea id="description" formControlName="description" rows="3"></textarea>
        </div>
        <div class="form-row">
          <div class="field">
            <label for="limit">Plafond (TND)</label>
            <input
              id="limit"
              type="number"
              min="0"
              step="0.01"
              formControlName="coverageLimit"
              aria-describedby="limit-error"
            />
            <app-field-error id="limit-error" [control]="form.controls.coverageLimit" />
          </div>
          <div class="field">
            <label for="deductible">Franchise (TND)</label>
            <input
              id="deductible"
              type="number"
              min="0"
              step="0.01"
              formControlName="deductible"
              aria-describedby="deductible-error"
            />
            <app-field-error id="deductible-error" [control]="form.controls.deductible" />
          </div>
          <div class="field">
            <label for="premium">Prime (TND)</label>
            <input
              id="premium"
              type="number"
              min="0"
              step="0.01"
              formControlName="basePremium"
              aria-describedby="premium-error"
            />
            <app-field-error id="premium-error" [control]="form.controls.basePremium" />
          </div>
        </div>
        <div class="form-actions">
          <button class="btn quiet" type="button" (click)="closed.emit()">Annuler</button>
          <button class="btn primary" type="submit" [disabled]="action.busy()">
            {{ guarantee() ? 'Enregistrer' : 'Ajouter la garantie' }}
          </button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class GuaranteeForm implements OnInit {
  readonly guarantee = input<Guarantee | null>(null);
  readonly closed = output<void>();
  readonly saved = output<void>();

  private readonly assurance = inject(AssuranceService);
  protected readonly action = actions();
  protected readonly types = entries(COVERAGE_TYPE);

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    name: ['', filled],
    coverageType: this.fb.control<CoverageType>('FRAIS_MEDICAUX'),
    description: [''],
    coverageLimit: this.amount(1),
    deductible: this.amount(0),
    basePremium: this.amount(0),
  });

  ngOnInit(): void {
    const guarantee = this.guarantee();
    if (guarantee) this.form.patchValue({ ...guarantee, description: guarantee.description ?? '' });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    this.action.run(
      this.assurance.saveGuarantee(this.guarantee()?.id ?? null, {
        name: value.name.trim(),
        coverageType: value.coverageType,
        description: value.description.trim() || null,
        coverageLimit: value.coverageLimit!,
        deductible: value.deductible!,
        basePremium: value.basePremium!,
      }),
      'Garantie enregistrée.',
      () => {
        this.saved.emit();
        this.closed.emit();
      },
    );
  }

  private amount(min: number) {
    return this.fb.control<number | null>(null, [Validators.required, Validators.min(min)]);
  }
}
