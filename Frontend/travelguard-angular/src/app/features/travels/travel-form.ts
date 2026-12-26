import { Component, inject, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { query } from '../../core/api/query';
import { VoyageService } from '../../core/api/voyage.service';
import { today } from '../../core/dates';
import { actions } from '../../core/ui/action';
import { dateBetween } from '../../core/validators';
import { Dialog } from '../../shared/dialog';
import { FieldError } from '../../shared/field-error';
import { LoadState } from '../../shared/load-state';

@Component({
  selector: 'app-travel-form',
  imports: [ReactiveFormsModule, Dialog, FieldError, LoadState],
  template: `
    <app-dialog title="Ajouter un voyage" (closed)="closed.emit()">
      <app-load-state [queries]="[destinations]" />
      @if (destinations.loaded()) {
        @if (destinations.data().length === 0) {
          <p>
            Aucune destination n’est encore proposée. Un gestionnaire doit d’abord en ajouter une au
            catalogue.
          </p>
        } @else {
          <form class="form" [formGroup]="form" (ngSubmit)="save()">
            <div class="field">
              <label for="destination">Destination</label>
              <select
                id="destination"
                formControlName="destinationId"
                aria-describedby="destination-error"
              >
                <option value="" disabled>Choisir une destination</option>
                @for (place of destinations.data(); track place.id) {
                  <option [value]="place.id">{{ place.city }}, {{ place.country }}</option>
                }
              </select>
              <app-field-error
                id="destination-error"
                [control]="form.controls.destinationId"
                [messages]="{ required: 'Choisissez une destination.' }"
              />
            </div>
            <div class="form-row">
              <div class="field">
                <label for="departure">Date de départ</label>
                <input
                  id="departure"
                  type="date"
                  formControlName="departureDate"
                  aria-describedby="departure-error"
                  [min]="today"
                  (change)="form.controls.returnDate.updateValueAndValidity()"
                />
                <app-field-error
                  id="departure-error"
                  [control]="form.controls.departureDate"
                  [messages]="{ dateMin: 'Le départ ne peut pas être dans le passé.' }"
                />
              </div>
              <div class="field">
                <label for="return">Date de retour</label>
                <input
                  id="return"
                  type="date"
                  formControlName="returnDate"
                  aria-describedby="return-error"
                  [min]="form.controls.departureDate.value || today"
                />
                <app-field-error
                  id="return-error"
                  [control]="form.controls.returnDate"
                  [messages]="{ dateMin: 'Le retour doit suivre le départ.' }"
                />
              </div>
            </div>
            <div class="form-actions">
              <button class="btn quiet" type="button" (click)="closed.emit()">Annuler</button>
              <button class="btn primary" type="submit" [disabled]="action.busy()">
                Ajouter le voyage
              </button>
            </div>
          </form>
        }
      }
    </app-dialog>
  `,
})
export class TravelForm {
  readonly closed = output<void>();
  readonly saved = output<void>();

  private readonly voyage = inject(VoyageService);
  protected readonly action = actions();
  protected readonly today = today();
  protected readonly destinations = query(() => this.voyage.allDestinations(), []);

  protected readonly form = inject(NonNullableFormBuilder).group({
    destinationId: ['', Validators.required],
    departureDate: [
      '',
      [
        Validators.required,
        dateBetween(
          () => today(),
          () => null,
        ),
      ],
    ],
    returnDate: [
      '',
      [
        Validators.required,
        dateBetween(
          () => this.departure(),
          () => null,
        ),
      ],
    ],
  });

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { destinationId, departureDate, returnDate } = this.form.getRawValue();
    this.action.run(
      this.voyage.createTravel(Number(destinationId), departureDate, returnDate),
      'Voyage ajouté. Un gestionnaire va préparer votre contrat.',
      () => {
        this.saved.emit();
        this.closed.emit();
      },
    );
  }

  /** `form` n'existe pas encore pendant sa propre création. */
  private departure(): string {
    return this.form?.controls.departureDate.value ?? '';
  }
}
