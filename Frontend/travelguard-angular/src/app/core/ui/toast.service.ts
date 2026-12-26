import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  text: string;
  error: boolean;
}

/** Messages courts affichés après une action. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 0;
  readonly toasts = signal<Toast[]>([]);

  success(text: string): void {
    this.show(text, false, 5000);
  }

  error(text: string): void {
    this.show(text, true, 9000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((toast) => toast.id !== id));
  }

  private show(text: string, error: boolean, duration: number): void {
    const id = this.nextId++;
    // Au plus deux messages, pour ne pas couvrir la page
    this.toasts.update((list) => [...list.slice(-1), { id, text, error }]);
    setTimeout(() => this.dismiss(id), duration);
  }
}
