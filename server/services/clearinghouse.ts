/**
 * Availity clearinghouse adapter
 * Handles X12 270/271 eligibility checks and COB discovery via Availity REST APIs.
 * Falls back to clearly-labelled demo/sandbox data when credentials are absent.
 */

const AVAILITY_BASE_URL = "https://api.availity.com/availity/v1";

interface AvailityToken {
  access_token: string;
  expires_in: number;
  fetchedAt: number;
}

let _cachedToken: AvailityToken | null = null;

async function getAvailityToken(): Promise<string | null> {
  const clientId = process.env.AVAILITY_CLIENT_ID;
  const clientSecret = process.env.AVAILITY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  // Return cached token if still valid (with 60s buffer)
  if (
    _cachedToken &&
    Date.now() - _cachedToken.fetchedAt < (_cachedToken.expires_in - 60) * 1000
  ) {
    return _cachedToken.access_token;
  }

  const res = await fetch(`${AVAILITY_BASE_URL}/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      scope: "hipaa",
    }).toString(),
  });

  if (!res.ok) {
    console.error("[Clearinghouse] Failed to obtain Availity token:", res.status);
    return null;
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  _cachedToken = { ...data, fetchedAt: Date.now() };
  return data.access_token;
}

// ─── Eligibility ───────────────────────────────────────────────────────────────

export interface EligibilityResult {
  coverageStatus: string;
  planName: string;
  copay: number;
  deductibleRemaining: number;
  oopRemaining: number;
  coverageEffectiveDate: string;
  isSandbox: boolean;
  rawResponse: Record<string, unknown>;
}

export async function checkEligibility(params: {
  memberId: string;
  insuranceProvider: string;
  dateOfBirth: string;
  procedureCode: string;
}): Promise<EligibilityResult> {
  const token = await getAvailityToken();

  if (!token) {
    // ── Demo / sandbox mode ──────────────────────────────────────────────────
    console.log("[Clearinghouse] No Availity credentials — using demo eligibility data");
    // Simulate realistic figures derived from the member ID for consistency
    const seed = params.memberId.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const copay = [20, 30, 40, 50][seed % 4];
    const deductibleRemaining = 200 + (seed % 10) * 100;
    const oopRemaining = 1000 + (seed % 15) * 100;

    return {
      coverageStatus: "active",
      planName: `${params.insuranceProvider} — Standard PPO (Demo)`,
      copay,
      deductibleRemaining,
      oopRemaining,
      coverageEffectiveDate: "2025-01-01",
      isSandbox: true,
      rawResponse: {
        source: "caresync_demo",
        note: "Sandbox response — connect AVAILITY_CLIENT_ID/SECRET for live data",
        memberId: params.memberId,
      },
    };
  }

  // ── Live Availity REST call ─────────────────────────────────────────────────
  const payload = {
    controlNumber: Date.now().toString().slice(-9),
    tradingPartnerId: "AVAILITY",
    informationSourceName: params.insuranceProvider,
    informationReceiverName: "CareSync",
    subscriber: {
      memberId: params.memberId,
      dateOfBirth: params.dateOfBirth,
    },
    encounter: {
      serviceTypeCodes: ["30"], // Health Benefit Plan Coverage
      procedureCode: params.procedureCode,
    },
  };

  const res = await fetch(`${AVAILITY_BASE_URL}/eligibility-and-benefits-requests`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("[Clearinghouse] Eligibility check failed:", res.status, body);
    throw new Error(`Availity eligibility check returned ${res.status}`);
  }

  const data = (await res.json()) as Record<string, unknown>;

  const subscriberInfo = (data.subscriberInfo ?? {}) as Record<string, unknown>;
  const benefitInfo = ((data.benefitsInformation as any[])?.[0] ?? {}) as Record<string, unknown>;

  return {
    coverageStatus: (subscriberInfo.coverageStatus as string) ?? "unknown",
    planName: (subscriberInfo.planDescription as string) ?? params.insuranceProvider,
    copay: parseFloat((benefitInfo.copay as string) ?? "0") || 0,
    deductibleRemaining: parseFloat((benefitInfo.deductibleRemaining as string) ?? "0") || 0,
    oopRemaining: parseFloat((benefitInfo.outOfPocketRemaining as string) ?? "0") || 0,
    coverageEffectiveDate: (subscriberInfo.coverageDate as string) ?? "",
    isSandbox: false,
    rawResponse: data,
  };
}

// ─── Coordination of Benefits ──────────────────────────────────────────────────

export interface COBPayer {
  rank: "primary" | "secondary" | "tertiary";
  payerId: string;
  payerName: string;
  groupNumber?: string;
  memberId?: string;
}

export interface COBResult {
  rankedPayers: COBPayer[];
  isSandbox: boolean;
  rawResponse: Record<string, unknown>;
}

export async function discoverCOB(params: {
  memberId: string;
  insuranceProvider: string;
  dateOfBirth: string;
}): Promise<COBResult> {
  const token = await getAvailityToken();

  if (!token) {
    // ── Demo / sandbox mode ──────────────────────────────────────────────────
    console.log("[Clearinghouse] No Availity credentials — using demo COB data");
    return {
      rankedPayers: [
        {
          rank: "primary",
          payerId: "DEMO_PAYER_001",
          payerName: `${params.insuranceProvider} (Primary)`,
          groupNumber: "GRP-10042",
          memberId: params.memberId,
        },
      ],
      isSandbox: true,
      rawResponse: {
        source: "caresync_demo",
        note: "Sandbox response — connect AVAILITY_CLIENT_ID/SECRET for live COB data",
      },
    };
  }

  // ── Live Availity COB discovery ─────────────────────────────────────────────
  const url = new URL(`${AVAILITY_BASE_URL}/coverage-order`);
  url.searchParams.set("memberId", params.memberId);
  url.searchParams.set("dateOfBirth", params.dateOfBirth);

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("[Clearinghouse] COB discovery failed:", res.status, body);
    throw new Error(`Availity COB discovery returned ${res.status}`);
  }

  const data = (await res.json()) as { coverageOrder?: unknown[] };
  const RANKS: Array<"primary" | "secondary" | "tertiary"> = ["primary", "secondary", "tertiary"];

  const rankedPayers: COBPayer[] = (data.coverageOrder ?? []).map((p: any, i: number) => ({
    rank: RANKS[i] ?? "tertiary",
    payerId: p.payerId ?? `PAYER_${i + 1}`,
    payerName: p.payerName ?? params.insuranceProvider,
    groupNumber: p.groupNumber,
    memberId: p.memberId ?? params.memberId,
  }));

  return { rankedPayers, isSandbox: false, rawResponse: data };
}
