/**
 * FHIR R4 resource builders — Da Vinci PAS profile (Prior Authorization Support)
 * Spec: https://hl7.org/fhir/us/davinci-pas/
 *
 * For MVP these build the Claim resource from an authorization record.
 * Phase 2 will add ClaimResponse, CommunicationRequest, and the full PAS server.
 */

export interface FHIRClaimParams {
  authorizationId: string;
  patientMemberId: string;
  providerNpi: string;
  providerOrg: string;
  insuranceProvider: string;
  procedureCode: string;
  procedureDescription: string;
  diagnosisCodes: string[];  // ICD-10-CM
  requestedDate: string;     // ISO date string e.g. "2025-10-15"
  estimatedCost?: number;
}

/**
 * Builds a FHIR R4 Claim resource conforming to the Da Vinci PAS profile.
 * The "use" field is set to "preauthorization" as required by PAS.
 */
export function buildClaimResource(p: FHIRClaimParams): Record<string, unknown> {
  const now = new Date().toISOString();
  const servicedDate = p.requestedDate.slice(0, 10);

  return {
    resourceType: "Claim",
    id: p.authorizationId,
    meta: {
      profile: [
        "http://hl7.org/fhir/us/davinci-pas/StructureDefinition/profile-claim",
      ],
    },
    status: "active",
    type: {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/claim-type",
          code: "professional",
          display: "Professional",
        },
      ],
    },
    use: "preauthorization",
    created: now,
    patient: {
      reference: `Patient/${p.patientMemberId}`,
      display: `Member ${p.patientMemberId}`,
    },
    provider: {
      reference: `Practitioner/${p.providerNpi}`,
      display: p.providerOrg,
    },
    priority: {
      coding: [
        {
          system: "http://terminology.hl7.org/CodeSystem/processpriority",
          code: "normal",
        },
      ],
    },
    insurer: {
      display: p.insuranceProvider,
    },
    insurance: [
      {
        sequence: 1,
        focal: true,
        coverage: {
          reference: `Coverage/${p.patientMemberId}`,
          display: `${p.insuranceProvider} coverage for ${p.patientMemberId}`,
        },
      },
    ],
    diagnosis: p.diagnosisCodes.map((code, i) => ({
      sequence: i + 1,
      diagnosisCodeableConcept: {
        coding: [
          {
            system: "http://hl7.org/fhir/sid/icd-10-cm",
            code: code,
            display: code,
          },
        ],
      },
    })),
    procedure: [
      {
        sequence: 1,
        date: servicedDate,
        procedureCodeableConcept: {
          coding: [
            {
              system: "http://www.ama-assn.org/go/cpt",
              code: p.procedureCode,
              display: p.procedureDescription,
            },
          ],
        },
      },
    ],
    item: [
      {
        sequence: 1,
        careTeamSequence: [],
        diagnosisSequence: p.diagnosisCodes.map((_, i) => i + 1),
        procedureSequence: [1],
        productOrService: {
          coding: [
            {
              system: "http://www.ama-assn.org/go/cpt",
              code: p.procedureCode,
              display: p.procedureDescription,
            },
          ],
        },
        servicedDate,
        ...(p.estimatedCost != null
          ? { net: { value: p.estimatedCost, currency: "USD" } }
          : {}),
      },
    ],
    total: p.estimatedCost != null
      ? { value: p.estimatedCost, currency: "USD" }
      : undefined,
  };
}
