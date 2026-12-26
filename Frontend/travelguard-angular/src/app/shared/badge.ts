import { Component, input } from '@angular/core';
import { Label } from '../core/labels';
import { Icon } from './icon';

/** État d'un dossier : couleur, icône et libellé ensemble, jamais la couleur seule. */
@Component({
  selector: 'app-badge',
  imports: [Icon],
  template: `<span [class]="label().tone">
    <app-icon [name]="label().icon" [size]="16" />{{ label().text }}
  </span>`,
  styles: `
    span {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 3px 10px 3px 8px;
      border-radius: 999px;
      background: var(--slate-soft);
      color: var(--slate);
      font-size: 0.875rem;
      font-weight: 600;
      white-space: nowrap;
    }
    .info {
      background: var(--teal-soft);
      color: var(--teal-dark);
    }
    .success {
      background: var(--green-soft);
      color: #17653f;
    }
    .warning {
      background: var(--amber-soft);
      color: #8f4b00;
    }
    .danger {
      background: var(--red-soft);
      color: #a52c23;
    }
  `,
})
export class Badge {
  readonly label = input.required<Label>();
}
