import { Component, computed, input } from '@angular/core';
import { Query } from '../core/api/query';
import { Icon } from './icon';

/** Chargement ou erreur d'une ou plusieurs requêtes. N'affiche rien quand tout est prêt. */
@Component({
  selector: 'app-load-state',
  imports: [Icon],
  template: `
    @if (failed(); as message) {
      <div class="panel" role="alert">
        <app-icon name="alert" [size]="24" />
        <div>
          <h2>Informations indisponibles</h2>
          <p>{{ message }}</p>
        </div>
        <button class="btn quiet" type="button" (click)="retry()">Réessayer</button>
      </div>
    } @else if (loading()) {
      <div class="bars" role="status">
        <span class="visually-hidden">Chargement…</span>
        <i></i><i></i><i></i>
      </div>
    }
  `,
  styles: `
    /* Sans contenu, le composant n'occupe aucune place dans la page */
    :host {
      display: contents;
    }
    .panel {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
    }
    .panel > div {
      flex: 1 1 240px;
    }
    .panel > app-icon {
      color: var(--red);
    }
    p {
      margin-top: 4px;
      color: var(--slate);
    }
    .bars {
      display: grid;
      gap: 12px;
    }
    i {
      height: 72px;
      border-radius: var(--radius-panel);
      background: #ece5d9;
      animation: pulse 1.2s ease-in-out infinite alternate;
    }
    @keyframes pulse {
      to {
        opacity: 0.45;
      }
    }
  `,
})
export class LoadState {
  readonly queries = input.required<Query<unknown>[]>();
  protected readonly failed = computed(
    () =>
      this.queries()
        .find((query) => query.error())
        ?.error() ?? null,
  );
  protected readonly loading = computed(() => this.queries().some((query) => !query.loaded()));

  protected retry(): void {
    this.queries()
      .filter((query) => query.error())
      .forEach((query) => query.reload());
  }
}

/** Vrai quand chaque requête a répondu, même par une erreur : le reste de la page peut s'afficher. */
export function settled(...queries: Query<unknown>[]) {
  return computed(() => queries.every((query) => query.loaded() || query.error() !== null));
}

/** Vrai quand toutes les données sont là : la page peut s'afficher. */
export function ready(...queries: Query<unknown>[]) {
  return computed(() => queries.every((query) => query.loaded() && !query.error()));
}
