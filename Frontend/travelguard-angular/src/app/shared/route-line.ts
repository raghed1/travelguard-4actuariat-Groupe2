import { Component, input } from '@angular/core';
import { Icon } from './icon';

export interface Stop {
  title: string;
  detail?: string | null;
  state: 'done' | 'current' | 'todo' | 'failed';
}

/** Itinéraire d'un dossier : chaque étape est une escale, du départ à l'arrivée. */
@Component({
  selector: 'app-route-line',
  imports: [Icon],
  template: `
    <ol [class.vertical]="vertical()">
      @for (stop of stops(); track stop.title) {
        <li [class]="stop.state" [attr.aria-current]="stop.state === 'current' ? 'step' : null">
          <span class="dot">
            @if (stop.state === 'done') {
              <app-icon name="check" [size]="14" />
            } @else if (stop.state === 'failed') {
              <app-icon name="close" [size]="14" />
            }
          </span>
          <div>
            <strong>{{ stop.title }}</strong>
            @if (stop.detail) {
              <span>{{ stop.detail }}</span>
            }
          </div>
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
    }
    li {
      position: relative;
      display: grid;
      align-content: start;
      justify-items: start;
      gap: 10px;
      padding-right: 12px;
    }
    li:not(:last-child)::before {
      content: '';
      position: absolute;
      top: 11px;
      left: 30px;
      right: 6px;
      border-top: 3px dotted var(--line-strong);
    }
    li.done:not(:last-child)::before {
      border-top-style: solid;
      border-color: var(--teal);
    }
    .dot {
      position: relative;
      display: grid;
      place-items: center;
      width: 24px;
      height: 24px;
      border: 3px solid var(--line-strong);
      border-radius: 50%;
      background: var(--surface);
      color: #fff;
    }
    .done .dot {
      border-color: var(--teal);
      background: var(--teal);
    }
    .current .dot {
      border-color: var(--coral);
      background: var(--coral);
      box-shadow: 0 0 0 4px rgb(255 107 74 / 0.24);
    }
    .failed .dot {
      border-color: var(--red);
      background: var(--red);
    }
    strong,
    div span {
      display: block;
    }
    strong {
      font-weight: 600;
      line-height: 1.3;
    }
    .todo strong {
      color: var(--slate);
      font-weight: 500;
    }
    div span {
      color: var(--slate);
      font-size: 0.875rem;
    }
    ol.vertical {
      grid-auto-flow: row;
      grid-auto-columns: auto;
    }
    .vertical li {
      grid-template-columns: 24px minmax(0, 1fr);
      gap: 14px;
      padding: 0 0 22px;
    }
    .vertical li:last-child {
      padding-bottom: 0;
    }
    .vertical li:not(:last-child)::before {
      top: 28px;
      bottom: 4px;
      left: 11px;
      right: auto;
      border-top: 0;
      border-left: 3px dotted var(--line-strong);
    }
    .vertical li.done:not(:last-child)::before {
      border-left: 3px solid var(--teal);
    }
    @media (max-width: 700px) {
      ol {
        grid-auto-flow: row;
        grid-auto-columns: auto;
      }
      li {
        grid-template-columns: 24px minmax(0, 1fr);
        gap: 14px;
        padding: 0 0 22px;
      }
      li:last-child {
        padding-bottom: 0;
      }
      li:not(:last-child)::before {
        top: 28px;
        bottom: 4px;
        left: 11px;
        right: auto;
        border-top: 0;
        border-left: 3px dotted var(--line-strong);
      }
      li.done:not(:last-child)::before {
        border-left: 3px solid var(--teal);
      }
    }
  `,
})
export class RouteLine {
  readonly stops = input.required<Stop[]>();
  readonly vertical = input(false);
}
