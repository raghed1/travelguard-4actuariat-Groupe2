import { formatDate } from '@angular/common';
import { Claim, ClaimHistory, ClaimStatus, Compensation } from '../../core/models';
import { Stop } from '../../shared/route-line';

const day = (value: string | null | undefined) =>
  value ? formatDate(value, 'd MMM y', 'fr') : null;

/**
 * Itinéraire d'une réclamation, du dépôt (MS3) au versement (MS4).
 * `compensation` vaut undefined si MS4 ne répond pas : on s'arrête alors à la décision,
 * pour ne pas annoncer « en calcul » une réclamation peut-être déjà payée.
 */
export function claimStops(
  claim: Claim,
  compensation: Compensation | null | undefined,
  history: ClaimHistory[] = [],
): Stop[] {
  const dateOf = (status: ClaimStatus) =>
    day(history.find((h) => h.newStatus === status && h.previousStatus !== status)?.changeDate);
  const { status } = claim;
  const decided = status === 'APPROVED' || status === 'REJECTED';

  const stops: Stop[] = [
    { title: 'Déposée', detail: day(claim.createdAt), state: 'done' },
    {
      title: status === 'SUBMITTED' ? 'Examen à venir' : 'Examen',
      detail: dateOf('IN_REVIEW'),
      state: decided ? 'done' : 'current',
    },
  ];

  if (status === 'REJECTED') {
    return [...stops, { title: 'Refusée', detail: dateOf('REJECTED'), state: 'failed' }];
  }

  stops.push({
    title: decided ? 'Approuvée' : 'Décision',
    detail: dateOf('APPROVED'),
    state: decided ? 'done' : 'todo',
  });
  if (compensation === undefined) return stops;

  const calculated = compensation != null && compensation.status !== 'PENDING';
  stops.push(
    {
      title: 'Calcul',
      detail: day(compensation?.calculatedAt),
      state: calculated ? 'done' : decided ? 'current' : 'todo',
    },
    compensation?.status === 'NO_PAYOUT'
      ? { title: 'Aucun versement', detail: 'Franchise supérieure au montant', state: 'done' }
      : {
          title: compensation?.status === 'PAID' ? 'Versée' : 'Versement',
          detail: day(compensation?.paidAt),
          state: compensation?.status === 'PAID' ? 'done' : calculated ? 'current' : 'todo',
        },
  );
  return stops;
}
