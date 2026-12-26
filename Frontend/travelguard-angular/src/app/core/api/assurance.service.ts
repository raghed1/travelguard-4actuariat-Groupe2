import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Contract, ContractGuarantee, Guarantee } from '../models';

/** MS1 : contrats et garanties. */
@Injectable({ providedIn: 'root' })
export class AssuranceService {
  private readonly http = inject(HttpClient);
  private readonly contracts = `${environment.apiUrl}/api/assurance/api/contracts`;
  private readonly guarantees = `${environment.apiUrl}/api/assurance/api/guarantees`;

  myContracts() {
    return this.http.get<Contract[]>(`${this.contracts}/mine`);
  }

  allContracts() {
    return this.http.get<Contract[]>(this.contracts);
  }

  contract(id: number) {
    return this.http.get<Contract>(`${this.contracts}/${id}`);
  }

  createContract(contractNumber: string, travelId: number) {
    return this.http.post<Contract>(this.contracts, { contractNumber, travelId });
  }

  /** Passe le contrat de DRAFT à ACTIVE : il n'est plus modifiable ensuite. */
  finalizeContract(id: number) {
    return this.http.put<Contract>(`${this.contracts}/${id}/finalize`, null);
  }

  deleteContract(id: number) {
    return this.http.delete<void>(`${this.contracts}/${id}`);
  }

  /** Prime, plafond et franchise sont copiés du catalogue par MS1. */
  addGuarantee(contractId: number, guaranteeId: number) {
    return this.http.post<ContractGuarantee>(
      `${this.contracts}/${contractId}/guarantees/${guaranteeId}`,
      {},
    );
  }

  removeGuarantee(contractGuaranteeId: number) {
    return this.http.delete<void>(`${this.contracts}/contract-guarantees/${contractGuaranteeId}`);
  }

  allGuarantees() {
    return this.http.get<Guarantee[]>(this.guarantees);
  }

  saveGuarantee(id: number | null, body: Omit<Guarantee, 'id'>) {
    return id === null
      ? this.http.post<Guarantee>(this.guarantees, body)
      : this.http.put<Guarantee>(`${this.guarantees}/${id}`, body);
  }

  deleteGuarantee(id: number) {
    return this.http.delete<void>(`${this.guarantees}/${id}`);
  }
}
