import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { query } from '../../core/api/query';
import { VoyageService } from '../../core/api/voyage.service';
import { Destination } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ConfirmService } from '../../core/ui/confirm.service';
import { filled } from '../../core/validators';
import { Dialog } from '../../shared/dialog';
import { Empty } from '../../shared/empty';
import { FieldError } from '../../shared/field-error';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';

@Component({
  selector: 'app-destinations',
  imports: [ReactiveFormsModule, Dialog, Empty, FieldError, Icon, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Destinations</h1>
          <p>Les clients choisissent dans cette liste quand ils enregistrent un voyage.</p>
        </div>
        <button class="btn primary" type="button" (click)="edit(null)">
          Ajouter une destination
        </button>
      </div>

      <app-load-state [queries]="[destinations]" />

      @if (isReady()) {
        <ul class="dossiers">
          @for (place of destinations.data(); track place.id) {
            <li class="dossier">
              <div>
                <h2>{{ place.city }}, {{ place.country }}</h2>
                @if (place.description) {
                  <p class="muted">{{ place.description }}</p>
                }
              </div>
              <div>
                <button
                  class="icon-btn"
                  type="button"
                  [attr.aria-label]="'Modifier ' + place.city"
                  (click)="edit(place)"
                >
                  <app-icon name="edit" />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  [attr.aria-label]="'Supprimer ' + place.city"
                  (click)="remove(place)"
                >
                  <app-icon name="trash" />
                </button>
              </div>
            </li>
          } @empty {
            <app-empty title="Aucune destination">
              Sans destination, un client ne peut pas enregistrer de voyage.
            </app-empty>
          }
        </ul>
      }
    </div>

    @if (editing(); as target) {
      <app-dialog
        [title]="target.id === null ? 'Ajouter une destination' : 'Modifier la destination'"
        (closed)="editing.set(null)"
      >
        <form class="form" [formGroup]="form" (ngSubmit)="save(target.id)">
          <div class="form-row">
            <div class="field">
              <label for="city">Ville</label>
              <input
                id="city"
                formControlName="city"
                autocomplete="off"
                aria-describedby="city-error"
              />
              <app-field-error id="city-error" [control]="form.controls.city" />
            </div>
            <div class="field">
              <label for="country">Pays</label>
              <input
                id="country"
                formControlName="country"
                autocomplete="off"
                aria-describedby="country-error"
              />
              <app-field-error id="country-error" [control]="form.controls.country" />
            </div>
          </div>
          <div class="field">
            <label for="description">Description <span class="muted">(facultatif)</span></label>
            <input id="description" formControlName="description" autocomplete="off" />
          </div>
          <div class="form-actions">
            <button class="btn quiet" type="button" (click)="editing.set(null)">Annuler</button>
            <button class="btn primary" type="submit" [disabled]="action.busy()">
              {{ target.id === null ? 'Ajouter la destination' : 'Enregistrer' }}
            </button>
          </div>
        </form>
      </app-dialog>
    }
  `,
})
export class Destinations {
  private readonly voyage = inject(VoyageService);
  private readonly confirm = inject(ConfirmService);
  protected readonly action = actions();

  protected readonly editing = signal<{ id: number | null } | null>(null);
  protected readonly destinations = query(() => this.voyage.allDestinations(), []);
  protected readonly isReady = ready(this.destinations);

  protected readonly form = inject(NonNullableFormBuilder).group({
    city: ['', filled],
    country: ['', filled],
    description: [''],
  });

  protected edit(place: Destination | null): void {
    this.form.reset(place ? { ...place, description: place.description ?? '' } : undefined);
    this.editing.set({ id: place?.id ?? null });
  }

  protected save(id: number | null): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { city, country, description } = this.form.getRawValue();
    this.action.run(
      this.voyage.saveDestination(id, {
        city: city.trim(),
        country: country.trim(),
        description: description.trim() || null,
      }),
      'Destination enregistrée.',
      () => {
        this.destinations.reload();
        this.editing.set(null);
      },
    );
  }

  protected remove(place: Destination): void {
    this.confirm.ask({
      title: 'Supprimer cette destination ?',
      text: `${place.city} ne sera plus proposée aux clients. Une destination utilisée par un voyage ne peut pas être supprimée.`,
      action: 'Supprimer la destination',
      proceed: () =>
        this.action.run(this.voyage.deleteDestination(place.id), 'Destination supprimée.', () =>
          this.destinations.reload(),
        ),
    });
  }
}
