import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { ClaimQueue } from './claim-queue';
import { MyClaims } from './my-claims';

@Component({
  selector: 'app-claims',
  imports: [ClaimQueue, MyClaims],
  template: `
    @if (auth.isStaff()) {
      <app-claim-queue />
    } @else {
      <app-my-claims />
    }
  `,
})
export class Claims {
  protected readonly auth = inject(AuthService);
}
