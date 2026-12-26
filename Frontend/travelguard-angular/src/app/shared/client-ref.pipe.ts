import { Pipe, PipeTransform } from '@angular/core';

/** Le backend ne connaît que l'identifiant Keycloak : on en montre la fin, assez pour comparer. */
@Pipe({ name: 'clientRef' })
export class ClientRefPipe implements PipeTransform {
  transform(subject: string | null): string {
    return subject ? `…${subject.slice(-6)}` : 'Inconnu';
  }
}
