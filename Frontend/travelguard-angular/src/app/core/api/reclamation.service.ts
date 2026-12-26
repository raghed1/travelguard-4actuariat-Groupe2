import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Claim, ClaimDocument, ClaimHistory, ClaimStatus } from '../models';

export type NewClaim = Pick<
  Claim,
  'contractId' | 'travelId' | 'claimType' | 'description' | 'incidentDate' | 'requestedAmount'
>;
export type NewDocument = Pick<ClaimDocument, 'documentName' | 'documentType' | 'documentUrl'>;

/** MS3 : réclamations, justificatifs et historique. */
@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private readonly http = inject(HttpClient);
  private readonly claims = `${environment.apiUrl}/api/reclamation/claims`;

  allClaims() {
    return this.http.get<Claim[]>(this.claims);
  }

  claimsOf(clientId: string) {
    return this.http.get<Claim[]>(`${this.claims}/client/${encodeURIComponent(clientId)}`);
  }

  claim(id: number) {
    return this.http.get<Claim>(`${this.claims}/${id}`);
  }

  create(claim: NewClaim) {
    return this.http.post<Claim>(this.claims, claim);
  }

  update(id: number, changes: Partial<NewClaim>) {
    return this.http.put<Claim>(`${this.claims}/${id}`, changes);
  }

  changeStatus(id: number, status: ClaimStatus, comment: string) {
    return this.http.put<Claim>(`${this.claims}/${id}/status`, { status, comment });
  }

  delete(id: number) {
    return this.http.delete<void>(`${this.claims}/${id}`);
  }

  documents(id: number) {
    return this.http.get<ClaimDocument[]>(`${this.claims}/${id}/documents`);
  }

  addDocument(id: number, document: NewDocument) {
    return this.http.post<ClaimDocument>(`${this.claims}/${id}/documents`, document);
  }

  history(id: number) {
    return this.http.get<ClaimHistory[]>(`${this.claims}/${id}/history`);
  }
}
