import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { Icon } from './icon';

/**
 * Fenêtre modale native (<dialog>) : focus, touche Échap et arrière-plan gérés par le navigateur.
 * Elle s'ouvre à l'affichage du composant : placer <app-dialog> dans un @if.
 */
@Component({
  selector: 'app-dialog',
  imports: [Icon],
  template: `
    <dialog #dialog aria-labelledby="dialog-title" (close)="closed.emit()">
      <header>
        <h2 id="dialog-title">{{ title() }}</h2>
        <button class="icon-btn" type="button" aria-label="Fermer" (click)="dialog.close()">
          <app-icon name="close" />
        </button>
      </header>
      <ng-content />
    </dialog>
  `,
  styles: `
    dialog {
      width: min(560px, calc(100vw - 32px));
      max-height: calc(100dvh - 32px);
      padding: 24px;
      border: 0;
      border-radius: var(--radius-panel);
      color: var(--night);
      box-shadow: 0 24px 60px rgb(11 46 79 / 0.28);
    }
    dialog::backdrop {
      background: rgb(11 46 79 / 0.55);
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 18px;
    }
  `,
})
export class Dialog {
  readonly title = input.required<string>();
  readonly closed = output<void>();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }
}
