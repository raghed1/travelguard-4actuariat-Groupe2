import { Component } from '@angular/core';

@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="4 7 24 18" width="34" height="26" aria-hidden="true">
      <path
        d="M7 21c5 0 4-10 9-10s4 10 9 10"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-dasharray="0.1 4.2"
      />
      <circle cx="7" cy="21" r="3" fill="currentColor" />
      <circle cx="25" cy="21" r="3" fill="#ff6b4a" />
    </svg>
    TravelGuard
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-size: 1.25rem;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
  `,
})
export class Logo {}
