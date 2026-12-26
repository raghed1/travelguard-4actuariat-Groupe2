import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty',
  template: `
    <h2>{{ title() }}</h2>
    <p><ng-content /></p>
    <ng-content select="[action]" />
  `,
  styles: `
    :host {
      display: grid;
      justify-items: start;
      gap: 8px;
      padding: 32px 24px;
      border: 1px dashed var(--line-strong);
      border-radius: var(--radius-panel);
    }
    p {
      max-width: 60ch;
      color: var(--slate);
      margin-bottom: 8px;
    }
  `,
})
export class Empty {
  readonly title = input.required<string>();
}
