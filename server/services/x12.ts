/**
 * X12 278 Health Care Services Review — Request & Response
 * Generates valid X12 v005010X217 (Prior Authorization) transaction sets.
 */

function pad(s: string | number, len: number, char = " "): string {
  return String(s).padEnd(len, char).slice(0, len);
}

function today(): string {
  return new Date().toISOString().slice(0, 10).replace(/-/g, "");
}

function timeNow(): string {
  return new Date().toISOString().slice(11, 16).replace(":", "");
}

export interface X12_278Params {
  authorizationId: string;
  submitterId: string;      // NPI or org ID of submitting provider
  receiverId: string;       // payer Trading Partner ID
  providerNpi: string;
  providerOrg: string;
  patientMemberId: string;
  patientDob: string;       // YYYYMMDD
  procedureCode: string;    // CPT or HCPCS
  diagnosisCodes: string[]; // ICD-10-CM
  urgency: string;          // routine | urgent | emergent
  requestedDate: string;    // YYYYMMDD
}

/**
 * Encodes a Prior Authorization request as an X12 278 transaction.
 * Returns the full interchange envelope as a tilde-delimited string.
 */
export function encodeX12_278Request(p: X12_278Params): string {
  const ctlNum = p.authorizationId.replace(/-/g, "").slice(0, 9).padStart(9, "0");
  const dateStr = today();
  const timeStr = timeNow();
  const shortDate = dateStr.slice(2); // YYMMDD for ISA

  // UM01 certification type: HS = health services review
  // UM02 service type: 3 = consultation
  // UM03 urgency: U = urgent, E = emergent, R = routine
  const urgencyCode = p.urgency === "urgent" ? "U" : p.urgency === "emergent" ? "E" : "R";

  // Segment count for SE (excludes ST and SE themselves)
  const diagSegCount = Math.min(p.diagnosisCodes.length, 12);
  // Fixed segments: ISA GS ST BHT HL(UMO) NM1(UMO) HL(Provider) NM1(Provider)
  //                 HL(Subscriber) NM1(Subscriber) DMG HL(Service) UM DTP HI[procedure]
  //                 HI[diag×N] SE GE IEA
  // ST body: BHT + 4×HL + 3×NM1 + DMG + UM + DTP + 1+diagN HI = 10 + diagSegCount
  const stBodySegments = 10 + diagSegCount;

  const segments: string[] = [
    // ISA — Interchange Control Header
    `ISA*00*          *00*          *ZZ*${pad(p.submitterId, 15)}*ZZ*${pad(p.receiverId, 15)}*${shortDate}*${timeStr}*^*00501*${ctlNum}*0*P*:`,
    // GS — Functional Group Header (HS = Health Care Eligibility/Benefit Inquiry)
    `GS*HS*${p.submitterId}*${p.receiverId}*${dateStr}*${timeStr}*1*X*005010X217`,
    // ST — Transaction Set Header
    `ST*278*0001*005010X217`,
    // BHT — Beginning of Hierarchical Transaction
    // BHT02=13 (request), BHT03=reference, BHT06=RV (request for review)
    `BHT*0007*13*${ctlNum}*${dateStr}*${timeStr}*RV`,

    // 2000A — Utilization Management Organization (Payer)
    `HL*1**20*1`,
    `NM1*X3*2*${p.receiverId}*****PI*${p.receiverId}`,

    // 2000B — Requesting Provider
    `HL*2*1*21*1`,
    `NM1*1P*2*${p.providerOrg.slice(0, 60)}*****XX*${p.providerNpi}`,

    // 2000C — Subscriber
    `HL*3*2*22*0`,
    `NM1*IL*1*PATIENT*FIRST****MI*${p.patientMemberId}`,
    `DMG*D8*${p.patientDob}`,

    // 2000E — Service (requested procedure)
    `HL*4*3*EV*0`,
    `UM*HS*${urgencyCode}***3**Y`,
    `DTP*472*D8*${p.requestedDate}`,

    // HI — Health Care Information Codes (procedure)
    `HI*BF:${p.procedureCode.replace(/[^A-Z0-9]/gi, "")}`,

    // HI — Diagnosis codes (ICD-10-CM)
    ...p.diagnosisCodes.slice(0, 12).map((code, i) =>
      `HI*${i === 0 ? "BK" : "BF"}:${code.replace(".", "")}`
    ),

    // SE — Transaction Set Trailer
    `SE*${stBodySegments}*0001`,
    // GE — Functional Group Trailer
    `GE*1*1`,
    // IEA — Interchange Control Trailer
    `IEA*1*${ctlNum}`,
  ];

  return segments.join("~\n") + "~";
}

// ─── X12 278 Response Decoder ─────────────────────────────────────────────────

export interface X12_278ResponseResult {
  authorizationNumber?: string;
  status: "approved" | "denied" | "pending" | "additional_info_required";
  statusMessage: string;
  certificationEffectiveDate?: string;
}

/**
 * Parses a raw X12 278 Response envelope and extracts the authorization decision.
 */
export function decodeX12_278Response(raw: string): X12_278ResponseResult {
  const segments = raw
    .split(/~\r?\n?/)
    .map((s) => s.trim())
    .filter(Boolean);

  let authorizationNumber: string | undefined;
  let status: X12_278ResponseResult["status"] = "pending";
  let statusMessage = "Response received — no decision segment found";
  let certificationEffectiveDate: string | undefined;

  for (const seg of segments) {
    const el = seg.split("*");
    const id = el[0];

    switch (id) {
      case "AAA":
        // Rejection reason
        status = "denied";
        statusMessage = el[3] ?? "Rejected — no reason provided";
        break;

      case "UM":
        // UM02 = certification action code
        // A1=approved, A3=denied, A4=modified, A6=additional info required, P1=pended
        switch (el[2]) {
          case "A1": status = "approved"; statusMessage = "Certified / Approved"; break;
          case "A3": status = "denied"; statusMessage = "Not Certified / Denied"; break;
          case "A4": status = "approved"; statusMessage = "Modified and Approved"; break;
          case "A6": status = "additional_info_required"; statusMessage = "Additional Information Required"; break;
          case "P1": status = "pending"; statusMessage = "Pended — under review"; break;
        }
        break;

      case "REF":
        // REF01=BB → authorization/certification number
        if (el[1] === "BB") authorizationNumber = el[2];
        break;

      case "DTP":
        // DTP01=472 → service date range for certification
        if (el[1] === "472" && el[3]) certificationEffectiveDate = el[3];
        break;
    }
  }

  return { authorizationNumber, status, statusMessage, certificationEffectiveDate };
}
