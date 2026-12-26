import { Component, computed, input } from '@angular/core';
import { IconName } from '../core/labels';

/** Tracés 24 × 24, au trait. */
const PATHS: Record<IconName, string> = {
  alert: 'M12 4 2.8 20h18.4zM12 10v4M12 17v.01',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  bag: 'M6 8h12a2 2 0 0 1 2 2v9H4v-9a2 2 0 0 1 2-2zM9 8V5h6v3M9 12v3M15 12v3',
  bank: 'M3 7h18v11H3zM12 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6.5 12.5v.01M17.5 12.5v.01',
  check: 'M5 12.5 10 17.5 19.5 7',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5V12l3 2',
  close: 'M6 6l12 12M18 6 6 18',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  file: 'M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h4',
  heart:
    'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 20 9.2C20 15 12 20 12 20zM12 10v5M9.5 12.5h5',
  home: 'M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z',
  logout: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  map: 'M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  minus: 'M5 12h14',
  plane: 'M21 3 3 10.5l6.5 3L12.5 20zM21 3 9.5 13.5',
  plus: 'M12 5v14M5 12h14',
  pulse: 'M3 12h4l3-7 4 14 3-7h4',
  shield: 'M12 3 5 6v5c0 4.8 2.9 8.3 7 10 4.1-1.7 7-5.2 7-10V6zM9 12l2.2 2.2L15.2 10',
  ticket: 'M3 7h18v3.5a1.8 1.8 0 0 0 0 3.5V17H3v-3a1.8 1.8 0 0 0 0-3.5zM14 7v10',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
};

/** Icône décorative : le sens est toujours donné par un texte voisin ou un aria-label. */
@Component({
  selector: 'app-icon',
  template: `<svg
    viewBox="0 0 24 24"
    [attr.width]="size()"
    [attr.height]="size()"
    aria-hidden="true"
  >
    <path [attr.d]="path()" />
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
  protected readonly path = computed(() => PATHS[this.name()]);
}
