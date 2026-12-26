import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { FormControl, FormGroup } from '@angular/forms';
import { Claim, Compensation, Contract, CoverageType } from '../../core/models';
import { claimStops } from './claim-stops';
import { coverageRules, coveredTypes, limitFor } from './coverage';

registerLocaleData(localeFr);

function contract(...lines: [CoverageType, number][]): Contract {
  return {
    startDate: '2026-03-10',
    endDate: '2026-03-20',
    contractGuarantees: lines.map(([coverageType, coverageLimit]) => ({
      coverageLimit,
      guarantee: { coverageType },
    })),
  } as Contract;
}

function check(
  current: Contract,
  claimType: string,
  incidentDate: string,
  requestedAmount: number,
) {
  const group = new FormGroup({
    claimType: new FormControl(claimType),
    incidentDate: new FormControl(incidentDate),
    requestedAmount: new FormControl(requestedAmount),
  });
  return coverageRules(() => current)(group);
}

describe('règles de couverture', () => {
  it('ne propose que les sinistres couverts et additionne les plafonds', () => {
    const current = contract(['FRAIS_MEDICAUX', 1000], ['FRAIS_MEDICAUX', 500]);
    expect(coveredTypes(current)).toEqual(['MEDICAL_EXPENSES']);
    expect(limitFor(current, 'MEDICAL_EXPENSES')).toBe(1500);
  });

  it('refuse un montant au-dessus du plafond', () => {
    const current = contract(['FRAIS_MEDICAUX', 1000]);
    expect(check(current, 'MEDICAL_EXPENSES', '2026-03-12', 1000)).toBeNull();
    expect(check(current, 'MEDICAL_EXPENSES', '2026-03-12', 1001)).toHaveProperty(
      'requestedAmount',
    );
  });

  it('accepte une annulation avant le départ, mais pas une perte de bagages', () => {
    const current = contract(['ANNULATION', 1000], ['PERTE_BAGAGES', 1000]);
    expect(check(current, 'TRIP_CANCELLATION', '2026-03-01', 100)).toBeNull();
    expect(check(current, 'BAGGAGE_LOSS', '2026-03-01', 100)).toHaveProperty('incidentDate');
  });
});

describe('itinéraire d’une réclamation', () => {
  const claim = (status: string) => ({ status, createdAt: '2026-03-12T10:00:00' }) as Claim;
  const states = (stops: { state: string }[]) => stops.map(({ state }) => state);

  it('avance jusqu’au versement', () => {
    expect(states(claimStops(claim('SUBMITTED'), null))).toEqual([
      'done',
      'current',
      'todo',
      'todo',
      'todo',
    ]);
    expect(states(claimStops(claim('APPROVED'), null))[3]).toBe('current');
    const paid = { status: 'PAID', calculatedAt: '2026-03-14T10:00:00' } as Compensation;
    expect(states(claimStops(claim('APPROVED'), paid)).every((state) => state === 'done')).toBe(
      true,
    );
  });

  it('n’invente pas de calcul en cours quand MS4 ne répond pas', () => {
    expect(states(claimStops(claim('APPROVED'), undefined))).toEqual(['done', 'done', 'done']);
  });

  it('s’arrête au refus', () => {
    expect(states(claimStops(claim('REJECTED'), null))).toEqual(['done', 'done', 'failed']);
  });
});
