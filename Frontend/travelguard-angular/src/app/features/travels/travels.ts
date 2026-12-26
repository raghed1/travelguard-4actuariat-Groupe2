import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { AllTravels } from './all-travels';
import { MyTravels } from './my-travels';

@Component({
  selector: 'app-travels',
  imports: [MyTravels, AllTravels],
  template: `
    @if (auth.isStaff()) {
      <app-all-travels />
    } @else {
      <app-my-travels />
    }
  `,
})
export class Travels {
  protected readonly auth = inject(AuthService);
}
