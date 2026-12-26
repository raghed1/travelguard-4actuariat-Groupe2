import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Compensation } from '../models';

/** MS4 : calcul et paiement. Une indemnisation porte l'identifiant de sa réclamation. */
@Injectable({ providedIn: 'root' })
export class IndemnisationService {
  private readonly http = inject(HttpClient);
  private readonly compensations = `${environment.apiUrl}/api/indemnisation/compensations`;

  mine() {
    return this.http.get<Compensation[]>(`${this.compensations}/mine`);
  }

  all() {
    return this.http.get<Compensation[]>(this.compensations);
  }

  calculate(claimId: number) {
    return this.http.post<Compensation>(`${this.compensations}/${claimId}/calculate`, null);
  }

  pay(claimId: number, reference: string) {
    return this.http.post<Compensation>(`${this.compensations}/${claimId}/payment`, { reference });
  }
}
