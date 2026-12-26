// Formes JSON renvoyées par les microservices (via la Gateway).

export type CoverageType = 'FRAIS_MEDICAUX' | 'ANNULATION' | 'PERTE_BAGAGES';
export type ContractStatus = 'DRAFT' | 'ACTIVE' | 'CANCELLED' | 'EXPIRED';
export type TravelStatus = 'PLANNED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type ClaimStatus = 'SUBMITTED' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED';
export type ClaimType =
  'MEDICAL_EXPENSES' | 'TRIP_CANCELLATION' | 'BAGGAGE_LOSS' | 'FLIGHT_DELAY' | 'OTHER';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type DocumentType = 'INVOICE' | 'MEDICAL_CERTIFICATE' | 'PHOTO' | 'POLICE_REPORT' | 'OTHER';
export type CompensationStatus = 'PENDING' | 'CALCULATED' | 'NO_PAYOUT' | 'PAID';

// MS1 — Assurance
export interface Guarantee {
  id: number;
  name: string;
  description: string | null;
  coverageType: CoverageType;
  basePremium: number;
  coverageLimit: number;
  deductible: number;
}

export interface ContractGuarantee {
  id: number;
  guarantee: Guarantee;
  coverageLimit: number;
  deductible: number;
  premium: number;
}

export interface Contract {
  id: number;
  contractNumber: string;
  ownerSubject: string | null;
  travelId: number;
  destination: string;
  startDate: string;
  endDate: string;
  premium: number;
  coverageLimit: number;
  deductible: number;
  status: ContractStatus;
  contractGuarantees: ContractGuarantee[];
}

// MS2 — Voyage
export interface Destination {
  id: number;
  country: string;
  city: string;
  description: string | null;
}

export interface Travel {
  id: number;
  ownerSubject: string | null;
  destination: Destination;
  departureDate: string;
  returnDate: string;
  status: TravelStatus;
}

// MS3 — Réclamations
export interface Claim {
  id: number;
  clientId: string;
  contractId: number;
  travelId: number;
  claimType: ClaimType;
  description: string | null;
  incidentDate: string;
  requestedAmount: number;
  status: ClaimStatus;
  /** Calculés par MS5 quelques secondes après la déclaration. */
  riskScore: number | null;
  riskLevel: RiskLevel | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimDocument {
  id: number;
  claimId: number;
  documentName: string;
  documentType: DocumentType;
  documentUrl: string;
  uploadDate: string;
}

export interface ClaimHistory {
  id: number;
  previousStatus: ClaimStatus | null;
  newStatus: ClaimStatus;
  comment: string | null;
  changeDate: string;
}

// MS4 — Indemnisation (l'identifiant est celui de la réclamation)
export interface Compensation {
  claimId: number;
  clientId: string;
  contractId: number;
  claimType: ClaimType;
  status: CompensationStatus;
  createdAt: string;
  requestedAmount: number | null;
  coverageLimit: number | null;
  deductible: number | null;
  approvedAmount: number | null;
  calculatedAt: string | null;
  paymentReference: string | null;
  paidAt: string | null;
}
