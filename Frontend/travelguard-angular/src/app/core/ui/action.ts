import { inject, signal } from '@angular/core';
import { finalize, Observable } from 'rxjs';
import { errorMessage } from '../api/error-message';
import { ToastService } from './toast.service';

/**
 * Lance une écriture vers l'API : bloque les doubles clics (busy), affiche le résultat,
 * puis exécute la suite en cas de succès. À appeler dans un champ de classe.
 */
export function actions() {
  const toast = inject(ToastService);
  const busy = signal(false);

  function run<T>(call: Observable<T>, success: string, then?: (result: T) => void): void {
    if (busy()) return;
    busy.set(true);
    call.pipe(finalize(() => busy.set(false))).subscribe({
      next: (result) => {
        toast.success(success);
        then?.(result);
      },
      error: fail,
    });
  }

  function fail(failure: unknown): void {
    toast.error(errorMessage(failure));
  }

  return { busy: busy.asReadonly(), run, fail };
}
