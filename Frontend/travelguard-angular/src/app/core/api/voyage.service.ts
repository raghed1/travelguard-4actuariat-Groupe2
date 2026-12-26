import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Destination, Travel, TravelStatus } from '../models';

/** MS2 : voyages et destinations. */
@Injectable({ providedIn: 'root' })
export class VoyageService {
  private readonly http = inject(HttpClient);
  private readonly travels = `${environment.apiUrl}/api/voyage/api/travels`;
  private readonly destinations = `${environment.apiUrl}/api/voyage/api/destinations`;

  myTravels() {
    return this.http.get<Travel[]>(`${this.travels}/mine`);
  }

  allTravels() {
    return this.http.get<Travel[]>(this.travels);
  }

  createTravel(destinationId: number, departureDate: string, returnDate: string) {
    return this.http.post<Travel>(this.travels, {
      // MS1 refuse encore un contrat si le voyage n'a pas de clientId numérique.
      // Le vrai propriétaire est ownerSubject, que MS2 lit dans le jeton.
      clientId: 0,
      destination: { id: destinationId },
      departureDate,
      returnDate,
    });
  }

  changeStatus(id: number, status: TravelStatus) {
    return this.http.patch<Travel>(`${this.travels}/${id}/status`, null, { params: { status } });
  }

  deleteTravel(id: number) {
    return this.http.delete<void>(`${this.travels}/${id}`);
  }

  allDestinations() {
    return this.http.get<Destination[]>(this.destinations);
  }

  saveDestination(id: number | null, body: Omit<Destination, 'id'>) {
    return id === null
      ? this.http.post<Destination>(this.destinations, body)
      : this.http.put<Destination>(`${this.destinations}/${id}`, body);
  }

  deleteDestination(id: number) {
    return this.http.delete<void>(`${this.destinations}/${id}`);
  }
}
