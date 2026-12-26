import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { ClientDashboard } from './client-dashboard';
import { StaffDashboard } from './staff-dashboard';

@Component({
  selector: 'app-dashboard',
  imports: [ClientDashboard, StaffDashboard],
  template: `
    @if (auth.isStaff()) {
      <app-staff-dashboard />
    } @else {
      <app-client-dashboard />
    }
  `,
})
export class Dashboard {
  protected readonly auth = inject(AuthService);
}
