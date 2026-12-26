import { Injectable, signal } from '@angular/core';

export interface ConfirmRequest {
  title: string;
  text: string;
  /** Verbe de l'action : il est repris sur le bouton. */
  action: string;
  proceed: () => void;
}

/** Demande de confirmation avant une action définitive (affichée par le composant App). */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmRequest | null>(null);

  ask(request: ConfirmRequest): void {
    this.request.set(request);
  }
}
