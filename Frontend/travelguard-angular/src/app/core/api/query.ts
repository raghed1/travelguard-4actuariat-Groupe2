import { DestroyRef, inject, Signal, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { errorMessage } from './error-message';

export interface Query<T> {
  readonly data: Signal<T>;
  readonly loading: Signal<boolean>;
  /** Vrai dès la première réponse : un rechargement ne fait pas clignoter la page. */
  readonly loaded: Signal<boolean>;
  readonly error: Signal<string | null>;
  reload(): void;
}

/**
 * Charge des données dès la création du composant et expose leur état en signaux.
 * À appeler dans un champ de classe (contexte d'injection).
 */
export function query<T>(source: () => Observable<T>, initial: T): Query<T> {
  const data = signal(initial);
  const loading = signal(false);
  const loaded = signal(false);
  const error = signal<string | null>(null);
  let pending: Subscription | undefined;

  const reload = () => {
    pending?.unsubscribe();
    loading.set(true);
    error.set(null);
    pending = source().subscribe({
      next: (value) => {
        data.set(value);
        loaded.set(true);
        loading.set(false);
      },
      error: (failure) => {
        error.set(errorMessage(failure));
        loading.set(false);
      },
    });
  };

  inject(DestroyRef).onDestroy(() => pending?.unsubscribe());
  reload();
  return {
    data: data.asReadonly(),
    loading: loading.asReadonly(),
    loaded: loaded.asReadonly(),
    error: error.asReadonly(),
    reload,
  };
}
