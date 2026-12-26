import { HttpErrorResponse } from '@angular/common/http';
import { errorMessage } from './error-message';

describe('errorMessage', () => {
  it('reprend le message du microservice', () => {
    const error = new HttpErrorResponse({ status: 409, error: { message: 'Contrat inactif' } });
    expect(errorMessage(error)).toBe('Contrat inactif');
  });

  it('explique le code HTTP quand le corps est vide', () => {
    expect(errorMessage(new HttpErrorResponse({ status: 403 }))).toContain('pas accès');
    expect(errorMessage(new HttpErrorResponse({ status: 0 }))).toContain('ne répond pas');
    expect(errorMessage(new HttpErrorResponse({ status: 503 }))).toContain('indisponible');
  });
});
