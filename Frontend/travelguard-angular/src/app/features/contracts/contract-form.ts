import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { VoyageService } from '../../core/api/voyage.service';
import { actions } from '../../core/ui/action';
import { filled } from '../../core/validators';
import { Dialog } from '../../shared/dialog';
import { FieldError } from '../../shared/field-error';
import { LoadState, ready } from '../../shared/load-state';

/** Création d'un contrat pour un voyage qui n'en a pas encore. */
@Component({
  selector: 'app-contract-form',
  imports: [ReactiveFormsModule, DatePipe, Dialog, FieldError, LoadState],
  template: `
    <app-dialog title="Créer un contrat" (closed)="closed.emit()">
      <app-load-state [queries]="[travels, contracts]" />
      @if (isReady()) {
        @if (available().length === 0) {
          <p>Tous les voyages ont déjà un contrat.</p>
        } @else {
          <form class="form" [formGroup]="form" (ngSubmit)="save()">
            <div class="field">
              <label for="travel">Voyage à assurer</label>
              <select id="travel" formControlName="travelId" aria-describedby="travel-error">
                <option value="" disabled>Choisir un voyage</option>
                @for (travel of available(); track travel.id) {
                  <option [value]="travel.id">
                    {{ travel.destination.city }}, {{ travel.departureDate | date: 'd MMM' }} au
                    {{ travel.returnDate | date: 'd MMM y' }}
                  </option>
                }
              </select>
              <app-field-error
                id="travel-error"
                [control]="form.controls.travelId"
                [messages]="{ required: 'Choisissez un voyage.' }"
              />
            </div>
            <div class="field">
              <label for="number">Numéro de contrat</label>
              <input
                id="number"
                formControlName="contractNumber"
                autocomplete="off"
                placeholder="TG-2026-014"
                aria-describedby="number-error number-hint"
              />
              <span class="hint" id="number-hint"
                >Il doit être unique et sera visible par le client.</span
              >
              <app-field-error id="number-error" [control]="form.controls.contractNumber" />
            </div>
            <div class="form-actions">
              <button class="btn quiet" type="button" (click)="closed.emit()">Annuler</button>
              <button class="btn primary" type="submit" [disabled]="action.busy()">
                Créer le contrat
              </button>
            </div>
          </form>
        }
      }
    </app-dialog>
  `,
})
export class ContractForm implements OnInit {
  readonly travelId = input<number | null>(null);
  readonly closed = output<void>();

  private readonly assurance = inject(AssuranceService);
  private readonly voyage = inject(VoyageService);
  private readonly router = inject(Router);
  protected readonly action = actions();

  protected readonly travels = query(() => this.voyage.allTravels(), []);
  protected readonly contracts = query(() => this.assurance.allContracts(), []);
  protected readonly isReady = ready(this.travels, this.contracts);
  protected readonly available = computed(() => {
    const insured = new Set(this.contracts.data().map(({ travelId }) => travelId));
    return this.travels
      .data()
      .filter(({ id, status }) => !insured.has(id) && status !== 'CANCELLED');
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    travelId: ['', Validators.required],
    contractNumber: ['', filled],
  });

  ngOnInit(): void {
    const travelId = this.travelId();
    if (travelId !== null) this.form.controls.travelId.setValue(String(travelId));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { travelId, contractNumber } = this.form.getRawValue();
    this.action.run(
      this.assurance.createContract(contractNumber.trim(), Number(travelId)),
      'Contrat créé. Ajoutez maintenant ses garanties.',
      (contract) => this.router.navigate(['/contrats', contract.id]),
    );
  }
}
