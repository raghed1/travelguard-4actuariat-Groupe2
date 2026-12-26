import {
  ClaimStatus,
  ClaimType,
  CompensationStatus,
  ContractStatus,
  CoverageType,
  DocumentType,
  RiskLevel,
  TravelStatus,
} from './models';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type IconName =
  | 'alert'
  | 'arrow'
  | 'bag'
  | 'bank'
  | 'check'
  | 'clock'
  | 'close'
  | 'edit'
  | 'external'
  | 'file'
  | 'heart'
  | 'home'
  | 'logout'
  | 'map'
  | 'menu'
  | 'minus'
  | 'plane'
  | 'plus'
  | 'pulse'
  | 'shield'
  | 'ticket'
  | 'trash';

export interface Label {
  text: string;
  tone: Tone;
  icon: IconName;
}

export const CLAIM_STATUS: Record<ClaimStatus, Label> = {
  SUBMITTED: { text: 'Déposée', tone: 'info', icon: 'file' },
  IN_REVIEW: { text: 'En examen', tone: 'warning', icon: 'clock' },
  APPROVED: { text: 'Approuvée', tone: 'success', icon: 'check' },
  REJECTED: { text: 'Refusée', tone: 'danger', icon: 'close' },
};

export const CONTRACT_STATUS: Record<ContractStatus, Label> = {
  DRAFT: { text: 'En préparation', tone: 'warning', icon: 'clock' },
  ACTIVE: { text: 'Actif', tone: 'success', icon: 'shield' },
  CANCELLED: { text: 'Annulé', tone: 'neutral', icon: 'close' },
  EXPIRED: { text: 'Expiré', tone: 'neutral', icon: 'minus' },
};

export const TRAVEL_STATUS: Record<TravelStatus, Label> = {
  PLANNED: { text: 'Prévu', tone: 'info', icon: 'plane' },
  ONGOING: { text: 'En cours', tone: 'success', icon: 'map' },
  COMPLETED: { text: 'Terminé', tone: 'neutral', icon: 'check' },
  CANCELLED: { text: 'Annulé', tone: 'neutral', icon: 'close' },
};

export const COMPENSATION_STATUS: Record<CompensationStatus, Label> = {
  PENDING: { text: 'À calculer', tone: 'warning', icon: 'clock' },
  CALCULATED: { text: 'À verser', tone: 'info', icon: 'bank' },
  NO_PAYOUT: { text: 'Aucun versement', tone: 'neutral', icon: 'minus' },
  PAID: { text: 'Versée', tone: 'success', icon: 'check' },
};

export const RISK_LEVEL: Record<RiskLevel, Label> = {
  LOW: { text: 'Risque faible', tone: 'success', icon: 'shield' },
  MEDIUM: { text: 'Risque moyen', tone: 'warning', icon: 'alert' },
  HIGH: { text: 'Risque élevé', tone: 'danger', icon: 'alert' },
};

export const CLAIM_TYPE: Record<ClaimType, string> = {
  MEDICAL_EXPENSES: 'Frais médicaux',
  TRIP_CANCELLATION: 'Annulation de voyage',
  BAGGAGE_LOSS: 'Perte de bagages',
  FLIGHT_DELAY: 'Retard de vol',
  OTHER: 'Autre sinistre',
};

export const COVERAGE_TYPE: Record<CoverageType, { text: string; icon: IconName }> = {
  FRAIS_MEDICAUX: { text: 'Frais médicaux', icon: 'heart' },
  ANNULATION: { text: 'Annulation', icon: 'ticket' },
  PERTE_BAGAGES: { text: 'Perte de bagages', icon: 'bag' },
};

export const DOCUMENT_TYPE: Record<DocumentType, string> = {
  INVOICE: 'Facture',
  MEDICAL_CERTIFICATE: 'Certificat médical',
  PHOTO: 'Photo',
  POLICE_REPORT: 'Déclaration de police',
  OTHER: 'Autre document',
};

/** Même correspondance que MS3 et MS4 : seuls ces sinistres peuvent être couverts. */
export const COVERAGE_OF_CLAIM: Partial<Record<ClaimType, CoverageType>> = {
  MEDICAL_EXPENSES: 'FRAIS_MEDICAUX',
  TRIP_CANCELLATION: 'ANNULATION',
  BAGGAGE_LOSS: 'PERTE_BAGAGES',
};

export function entries<K extends string, V>(map: Record<K, V>): [K, V][] {
  return Object.entries(map) as [K, V][];
}
