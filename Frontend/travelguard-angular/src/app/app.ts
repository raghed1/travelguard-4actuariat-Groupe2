import { afterRenderEffect, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmService } from './core/ui/confirm.service';
import { ToastService } from './core/ui/toast.service';
import { Dialog } from './shared/dialog';
import { Icon } from './shared/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Dialog, Icon],
  template: `
    <router-outlet />

    @if (confirm.request(); as request) {
      <app-dialog #dialog [title]="request.title" (closed)="confirm.request.set(null)">
        <p class="text">{{ request.text }}</p>
        <div class="form-actions">
          <button class="btn quiet" type="button" (click)="confirm.request.set(null)">
            Annuler
          </button>
          <button
            class="btn danger"
            type="button"
            (click)="request.proceed(); confirm.request.set(null)"
          >
            {{ request.action }}
          </button>
        </div>
      </app-dialog>
    }

    <div #region class="toasts" popover="manual" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class.error]="toast.error">
          <app-icon [name]="toast.error ? 'alert' : 'check'" />
          <span>{{ toast.text }}</span>
          <button type="button" aria-label="Fermer le message" (click)="toasts.dismiss(toast.id)">
            <app-icon name="close" [size]="18" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .text {
      margin-bottom: 24px;
    }
    .toasts {
      position: fixed;
      inset: auto 16px 16px auto;
      width: min(420px, calc(100vw - 32px));
      margin: 0;
      padding: 0;
      overflow: visible;
      border: 0;
      background: none;
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 14px 16px;
      border-radius: var(--radius);
      background: var(--night);
      color: #fff;
      box-shadow: 0 10px 30px rgb(11 46 79 / 0.3);
    }
    .toast + .toast {
      margin-top: 10px;
    }
    .toast.error {
      background: #8f231b;
    }
    .toast span {
      flex: 1;
    }
    .toast app-icon {
      margin-top: 2px;
    }
    button:not(.btn) {
      display: grid;
      padding: 2px;
      border: 0;
      background: none;
      color: inherit;
      cursor: pointer;
    }
  `,
})
export class App {
  protected readonly confirm = inject(ConfirmService);
  protected readonly toasts = inject(ToastService);
  private readonly region = viewChild.required<ElementRef<HTMLElement>>('region');

  constructor() {
    // Un popover rouvert passe au premier plan : le message reste lisible au-dessus d'une fenêtre
    afterRenderEffect(() => {
      const region = this.region().nativeElement;
      if (region.matches(':popover-open')) region.hidePopover();
      if (this.toasts.toasts().length > 0) region.showPopover();
    });
  }
}
