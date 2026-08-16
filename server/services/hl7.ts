/**
 * HL7 v2.5.1 message builders — ADT stubs for EHR writeback
 * Phase 2 will wire these to live EHR endpoints (Epic, Cerner, VistA).
 * For MVP they are generated and logged server-side when an authorization status changes.
 */

function hl7Timestamp(d = new Date()): string {
  return d.toISOString().replace(/[-T:.Z]/g, "").slice(0, 12);
}

function seg(...fields: (string | undefined)[]): string {
  return fields.map((f) => f ?? "").join("|");
}

export interface ADT_A01Params {
  patientMemberId: string;
  patientDateOfBirth: string; // YYYYMMDD
  insuranceProvider: string;
  authorizationId: string;
  authorizationStatus: string;
  providerNpi: string;
  providerOrg: string;
}

/**
 * Builds a minimal HL7 v2.5.1 ADT A01 (Admit / Visit Notification) message.
 * Used as the foundation for Phase 2 EHR writeback when an authorization is decided.
 *
 * Segment order: MSH | EVN | PID | PV1 | ZPA (CareSync private)
 */
export function encodeADT_A01(p: ADT_A01Params): string {
  const ts = hl7Timestamp();
  const msgCtl = p.authorizationId.replace(/-/g, "").slice(0, 20);

  const message = [
    // MSH — Message Header
    seg(
      "MSH",
      "^~\\&",                    // encoding characters
      "CARESYNC",                  // sending application
      "CARESYNC",                  // sending facility
      "EHR",                       // receiving application
      "",                          // receiving facility
      ts,                          // date/time of message
      "",                          // security
      "ADT^A01^ADT_A01",           // message type
      msgCtl,                      // message control ID
      "P",                         // processing ID (P=production)
      "2.5.1"                      // HL7 version
    ),
    // EVN — Event Type
    seg("EVN", "A01", ts),
    // PID — Patient Identification
    seg(
      "PID",
      "1",                                                    // set ID
      "",                                                     // patient ID (deprecated in v2.5+)
      `${p.patientMemberId}^^^${p.insuranceProvider}^MR`,     // patient identifier list
      "",                                                     // alternate patient ID (deprecated)
      "PATIENT^UNKNOWN",                                      // patient name (placeholder — no PHI stored)
      "",                                                     // mother's maiden name
      p.patientDateOfBirth                                    // date of birth YYYYMMDD
    ),
    // PV1 — Patient Visit
    seg(
      "PV1",
      "1",                                                    // set ID
      "O",                                                    // patient class: O = outpatient
      "",                                                     // assigned patient location
      "1",                                                    // admission type
      "",                                                     // preadmit number
      "",                                                     // prior patient location
      `${p.providerNpi}^PROVIDER^^^${p.providerOrg}`          // attending doctor
    ),
    // ZPA — CareSync private segment: authorization context
    seg("ZPA", p.authorizationId, p.authorizationStatus, ts),
  ];

  // HL7 v2 uses carriage return as segment terminator
  return message.join("\r");
}
