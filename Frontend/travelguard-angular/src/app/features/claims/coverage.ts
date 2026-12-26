import { ValidatorFn } from '@angular/forms';
import { formatDate, formatNumber } from '@angular/common';
import { today } from '../../core/dates';
import { COVERAGE_OF_CLAIM } from '../../core/labels';
import { ClaimType, Contract } from '../../core/models';

/**
 * Règles de MS3, reprises ici pour guider la saisie. MS3 les vérifie de nouveau à l'envoi.
 */

/** Types de sinistre couverts par au moins une garantie du contrat. */
export function coveredTypes(contract: Contract): ClaimType[] {
  const types = Object.keys(COVERAGE_OF_CLAIM) as ClaimType[];
  return types.filter((type) => limitFor(contract, type) > 0);
}

/** Montant maximal : les plafonds des garanties du même type s'additionnent. */
export function limitFor(contract: Contract, type: ClaimType): number {
  return contract.contractGuarantees
    .filter((line) => line.guarantee.coverageType === COVERAGE_OF_CLAIM[type])
    .reduce((sum, line) => sum + (line.coverageLimit ?? 0), 0);
}

/** Dates de sinistre acceptées. Une annulation peut arriver avant le départ. */
export function incidentPeriod(contract: Contract, type: ClaimType) {
  return {
    min: type === 'TRIP_CANCELLATION' ? null : contract.startDate,
    max: contract.endDate < today() ? contract.endDate : today(),
  };
}

/** À poser sur un groupe { claimType, incidentDate, requestedAmount }. */
export function coverageRules(contract: () => Contract | null): ValidatorFn {
  return (group) => {
    const current = contract();
    const { claimType, incidentDate, requestedAmount } = group.value;
    if (!current || !claimType) return null;
    const errors: Record<string, string> = {};

    const { min, max } = incidentPeriod(current, claimType);
    if (incidentDate && incidentDate > max) {
      errors['incidentDate'] =
        max === today()
          ? 'La date ne peut pas être dans le futur.'
          : `La date doit précéder le retour, le ${shortDate(max)}.`;
    } else if (incidentDate && min && incidentDate < min) {
      errors['incidentDate'] = `Le voyage commence le ${shortDate(min)}.`;
    }

    const limit = limitFor(current, claimType);
    if (requestedAmount > limit) {
      errors['requestedAmount'] =
        `Le plafond de votre garantie est de ${formatNumber(limit, 'fr', '1.0-2')} TND.`;
    }
    return Object.keys(errors).length > 0 ? errors : null;
  };
}

function shortDate(value: string): string {
  return formatDate(value, 'd MMMM y', 'fr');
}
