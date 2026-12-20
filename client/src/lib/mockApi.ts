// Static-demo mock API — only installed when VITE_STATIC_DEMO=true
// (GitHub Pages build). Intercepts fetch() calls to /api/* and returns
// realistic sample data so every page renders and clicks through with
// no backend. Nothing here runs in the normal full-stack build, and
// nothing is saved: state lives in memory + localStorage (auth/role).

const AUTH_KEY = "caresync-demo-auth";
const ROLE_KEY = "caresync-demo-role";

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
const daysFromNow = (d: number) => new Date(now + d * 86400_000).toISOString();

// Procedures mirror server/seed.ts
const procedures = [
  { id: "proc-70450", code: "70450", codeType: "CPT", description: "CT scan of head or brain without contrast", category: "Diagnostic Imaging", typicalCost: "450.00", requiresAuth: true },
  { id: "proc-70553", code: "70553", codeType: "CPT", description: "MRI brain with and without contrast", category: "Diagnostic Imaging", typicalCost: "1200.00", requiresAuth: true },
  { id: "proc-27447", code: "27447", codeType: "CPT", description: "Total knee arthroplasty (replacement)", category: "Orthopedic Surgery", typicalCost: "35000.00", requiresAuth: true },
  { id: "proc-29881", codeType: "CPT", code: "29881", description: "Arthroscopy, knee, surgical with meniscectomy", category: "Orthopedic Surgery", typicalCost: "8500.00", requiresAuth: true },
  { id: "proc-93000", code: "93000", codeType: "CPT", description: "Electrocardiogram (ECG) complete", category: "Cardiovascular", typicalCost: "125.00", requiresAuth: false },
  { id: "proc-93458", code: "93458", codeType: "CPT", description: "Cardiac catheterization with angiography", category: "Cardiovascular", typicalCost: "12500.00", requiresAuth: true },
  { id: "proc-99213", code: "99213", codeType: "CPT", description: "Office visit, established patient, moderate complexity", category: "Evaluation & Management", typicalCost: "150.00", requiresAuth: false },
  { id: "proc-97110", code: "97110", codeType: "CPT", description: "Physical therapy, therapeutic exercises", category: "Physical Therapy", typicalCost: "85.00", requiresAuth: true },
  { id: "proc-j9035", code: "J9035", codeType: "HCPCS", description: "Bevacizumab injection (cancer treatment)", category: "Oncology", typicalCost: "2500.00", requiresAuth: true },
  { id: "proc-g0439", code: "G0439", codeType: "HCPCS", description: "Annual wellness visit, includes personalized prevention plan", category: "Preventive Care", typicalCost: "175.00", requiresAuth: false },
];

const patients = [
  { id: "pat-1", userId: null, dateOfBirth: "1968-04-12", memberId: "MBR-100482", insuranceProvider: "BlueCross BlueShield", insurancePlan: "PPO Gold", deductible: "1500.00", deductibleMet: "1120.00", outOfPocketMax: "6000.00", outOfPocketMet: "2380.00" },
  { id: "pat-2", userId: null, dateOfBirth: "1975-09-03", memberId: "MBR-100517", insuranceProvider: "Aetna", insurancePlan: "Choice POS II", deductible: "2000.00", deductibleMet: "640.00", outOfPocketMax: "7500.00", outOfPocketMet: "1210.00" },
  { id: "pat-3", userId: null, dateOfBirth: "1959-01-27", memberId: "MBR-100633", insuranceProvider: "UnitedHealthcare", insurancePlan: "Medicare Advantage PPO", deductible: "500.00", deductibleMet: "500.00", outOfPocketMax: "3400.00", outOfPocketMet: "1875.00" },
  { id: "pat-4", userId: null, dateOfBirth: "1988-06-19", memberId: "MBR-100741", insuranceProvider: "Cigna", insurancePlan: "Open Access Plus", deductible: "1000.00", deductibleMet: "210.00", outOfPocketMax: "5000.00", outOfPocketMet: "455.00" },
  { id: "pat-5", userId: null, dateOfBirth: "1972-11-30", memberId: "MBR-100856", insuranceProvider: "BlueCross BlueShield", insurancePlan: "HMO Silver", deductible: "2500.00", deductibleMet: "1990.00", outOfPocketMax: "8000.00", outOfPocketMet: "3120.00" },
  { id: "pat-6", userId: null, dateOfBirth: "1994-02-14", memberId: "MBR-100902", insuranceProvider: "Kaiser Permanente", insurancePlan: "Signature HMO", deductible: "750.00", deductibleMet: "0.00", outOfPocketMax: "4500.00", outOfPocketMet: "120.00" },
];

function ai(likelihood: number, reasoning: string, risk: string[] = [], missing: string[] = []) {
  return {
    approvalLikelihood: likelihood,
    approvalProbability: likelihood,
    reasoning,
    riskFactors: risk,
    missingDocFlags: missing,
    alternatives: [],
    costNarrative: "Estimated patient responsibility reflects copay plus remaining deductible under the member's current plan.",
  };
}

interface DemoAuth {
  id: string; patientId: string; providerId: string; procedureId: string;
  status: string; urgency: string; clinicalJustification: string;
  diagnosisCodes: string[]; requestedDate: string; serviceDate: string | null;
  submittedAt: string; reviewedAt: string | null; reviewedBy: string | null;
  reviewNotes: string | null; aiAnalysis: unknown; estimatedCost: string | null;
  patientResponsibility: string | null; x12Envelope: string | null; fhirClaim: unknown;
}

const authorizations: DemoAuth[] = [
  {
    id: "demo-auth-001", patientId: "pat-1", providerId: "prov-demo", procedureId: "proc-70553",
    status: "pending", urgency: "urgent",
    clinicalJustification: "Persistent headaches with new visual disturbance over 3 weeks; CT inconclusive. MRI brain with/without contrast requested to rule out intracranial lesion before neurology follow-up.",
    diagnosisCodes: ["G44.1", "H53.9"], requestedDate: daysFromNow(4), serviceDate: daysFromNow(6),
    submittedAt: hoursAgo(9), reviewedAt: null, reviewedBy: null, reviewNotes: null,
    aiAnalysis: ai(84, "Diagnosis codes align with imaging indication; prior CT documented, step therapy satisfied.", ["High-cost imaging"], []),
    estimatedCost: "1200.00", patientResponsibility: "380.00",
    x12Envelope: "ISA*00*          *00*          *ZZ*CARESYNC       *ZZ*BCBS           *~ST*278*0001*005010X217~ (demo sample)",
    fhirClaim: { resourceType: "Claim", status: "active", use: "preauthorization" },
  },
  {
    id: "demo-auth-002", patientId: "pat-2", providerId: "prov-demo", procedureId: "proc-27447",
    status: "in_progress", urgency: "routine",
    clinicalJustification: "End-stage osteoarthritis, right knee. Failed 6 months conservative management including PT, injections, and NSAIDs. BMI optimized, cardiology cleared for surgery.",
    diagnosisCodes: ["M17.11"], requestedDate: daysFromNow(21), serviceDate: daysFromNow(28),
    submittedAt: hoursAgo(52), reviewedAt: null, reviewedBy: null, reviewNotes: "Peer-to-peer scheduled with medical director.",
    aiAnalysis: ai(71, "Conservative therapy documented; surgical indication strong. Cost is above regional median.", ["High total cost", "Site-of-service review likely"], ["Weight-bearing X-ray report"]),
    estimatedCost: "35000.00", patientResponsibility: "4200.00",
    x12Envelope: "ISA*00*          *00*          *ZZ*CARESYNC       *ZZ*AETNA          *~ST*278*0002*005010X217~ (demo sample)",
    fhirClaim: { resourceType: "Claim", status: "active", use: "preauthorization" },
  },
  {
    id: "demo-auth-003", patientId: "pat-3", providerId: "prov-demo", procedureId: "proc-93458",
    status: "approved", urgency: "urgent",
    clinicalJustification: "Exertional angina, positive stress test with anterior wall ischemia. Cardiac catheterization with angiography indicated per ACC/AHA guidelines.",
    diagnosisCodes: ["I20.9", "R94.39"], requestedDate: daysFromNow(2), serviceDate: daysFromNow(3),
    submittedAt: hoursAgo(96), reviewedAt: hoursAgo(70), reviewedBy: "admin-demo",
    reviewNotes: "Approved — guideline-concordant, documentation complete.",
    aiAnalysis: ai(93, "Positive functional test plus symptoms; catheterization clearly indicated."),
    estimatedCost: "12500.00", patientResponsibility: "950.00",
    x12Envelope: "ISA*00*          *00*          *ZZ*CARESYNC       *ZZ*UHC            *~ST*278*0003*005010X217~ (demo sample)",
    fhirClaim: { resourceType: "Claim", status: "active", use: "preauthorization" },
  },
  {
    id: "demo-auth-004", patientId: "pat-4", providerId: "prov-demo", procedureId: "proc-29881",
    status: "denied", urgency: "routine",
    clinicalJustification: "Medial meniscus tear on MRI with mechanical catching. Arthroscopy with partial meniscectomy requested after 4 weeks of PT.",
    diagnosisCodes: ["M23.221"], requestedDate: daysFromNow(14), serviceDate: null,
    submittedAt: hoursAgo(240), reviewedAt: hoursAgo(190), reviewedBy: "admin-demo",
    reviewNotes: "Denied — payer requires 6 weeks of documented conservative therapy before arthroscopy for degenerative tear. Appeal with PT progress notes.",
    aiAnalysis: ai(42, "Degenerative tear with short conservative course; payer policy typically requires longer PT trial.", ["Step therapy incomplete"], ["PT progress notes (weeks 5–6)"]),
    estimatedCost: "8500.00", patientResponsibility: "2100.00",
    x12Envelope: null, fhirClaim: null,
  },
  {
    id: "demo-auth-005", patientId: "pat-5", providerId: "prov-demo", procedureId: "proc-j9035",
    status: "approved", urgency: "routine",
    clinicalJustification: "Metastatic colorectal cancer on FOLFOX + bevacizumab, cycle 5. Continued therapy per NCCN guidelines; last imaging shows partial response.",
    diagnosisCodes: ["C18.9", "C78.7"], requestedDate: daysFromNow(7), serviceDate: daysFromNow(8),
    submittedAt: hoursAgo(150), reviewedAt: hoursAgo(120), reviewedBy: "admin-demo",
    reviewNotes: "Approved for 3 additional cycles.",
    aiAnalysis: ai(89, "NCCN-concordant regimen with documented response."),
    estimatedCost: "2500.00", patientResponsibility: "510.00",
    x12Envelope: "ISA*00*          *00*          *ZZ*CARESYNC       *ZZ*BCBS           *~ST*278*0005*005010X217~ (demo sample)",
    fhirClaim: { resourceType: "Claim", status: "active", use: "preauthorization" },
  },
  {
    id: "demo-auth-006", patientId: "pat-6", providerId: "prov-demo", procedureId: "proc-97110",
    status: "pending", urgency: "routine",
    clinicalJustification: "Post-operative ACL reconstruction week 6. Requesting 12 additional PT visits for progressive strengthening and return-to-sport testing.",
    diagnosisCodes: ["S83.511D", "Z98.890"], requestedDate: daysFromNow(3), serviceDate: daysFromNow(5),
    submittedAt: hoursAgo(26), reviewedAt: null, reviewedBy: null, reviewNotes: null,
    aiAnalysis: ai(78, "Post-op protocol supports continued PT; visit count within plan norms."),
    estimatedCost: "1020.00", patientResponsibility: "300.00",
    x12Envelope: null, fhirClaim: null,
  },
  {
    id: "demo-auth-007", patientId: "pat-1", providerId: "prov-demo", procedureId: "proc-70450",
    status: "approved", urgency: "routine",
    clinicalJustification: "Headache workup, first-line imaging before MRI consideration.",
    diagnosisCodes: ["G44.1"], requestedDate: daysFromNow(-12), serviceDate: daysFromNow(-10),
    submittedAt: hoursAgo(360), reviewedAt: hoursAgo(330), reviewedBy: "admin-demo",
    reviewNotes: "Approved.",
    aiAnalysis: ai(88, "Standard first-line imaging for presentation."),
    estimatedCost: "450.00", patientResponsibility: "90.00",
    x12Envelope: null, fhirClaim: null,
  },
];

function activitiesFor(auth: DemoAuth) {
  const acts = [
    { id: `${auth.id}-act-1`, authorizationId: auth.id, type: "submitted", description: "Authorization request submitted by provider (demo data)", performedBy: "provider-demo", performedAt: auth.submittedAt, metadata: null, hash: "a1b2c3d4e5f60718293a4b5c6d7e8f90" },
    { id: `${auth.id}-act-2`, authorizationId: auth.id, type: "ai_analyzed", description: `AI analysis complete — approval likelihood: ${(auth.aiAnalysis as { approvalLikelihood: number }).approvalLikelihood}%`, performedBy: null, performedAt: new Date(new Date(auth.submittedAt).getTime() + 3600_000).toISOString(), metadata: null, hash: "b2c3d4e5f60718293a4b5c6d7e8f90a1" },
    { id: `${auth.id}-act-3`, authorizationId: auth.id, type: "eligibility_checked", description: "Eligibility verified — coverage active", performedBy: null, performedAt: new Date(new Date(auth.submittedAt).getTime() + 2 * 3600_000).toISOString(), metadata: null, hash: "c3d4e5f60718293a4b5c6d7e8f90a1b2" },
  ];
  if (auth.reviewedAt) {
    acts.push({
      id: `${auth.id}-act-4`, authorizationId: auth.id,
      type: auth.status === "approved" ? "approved" : auth.status === "denied" ? "denied" : "reviewed",
      description: `Authorization ${auth.status} by admin${auth.reviewNotes ? `: ${auth.reviewNotes}` : ""}`,
      performedBy: "admin-demo", performedAt: auth.reviewedAt, metadata: null,
      hash: "d4e5f60718293a4b5c6d7e8f90a1b2c3",
    });
  }
  return acts;
}

function enriched(auth: DemoAuth) {
  const patient = patients.find((p) => p.id === auth.patientId);
  const procedure = procedures.find((p) => p.id === auth.procedureId);
  return {
    ...auth,
    patientMemberId: patient?.memberId ?? null,
    patientInsuranceProvider: patient?.insuranceProvider ?? null,
    procedureCode: procedure?.code ?? null,
    procedureDescription: procedure?.description ?? null,
    procedureCategory: procedure?.category ?? null,
  };
}

function demoUser() {
  const role = localStorage.getItem(ROLE_KEY);
  return {
    id: "demo-user", email: "demo@caresync.example",
    firstName: "Demo", lastName: "User", profileImageUrl: null,
    role: role || null,
    createdAt: hoursAgo(24 * 30), updatedAt: hoursAgo(1),
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status, headers: { "Content-Type": "application/json" },
  });
}

async function handleApi(method: string, url: URL, bodyText: string): Promise<Response> {
  const path = url.pathname;
  const body = bodyText ? JSON.parse(bodyText) : {};

  if (path === "/api/auth/user") {
    if (localStorage.getItem(AUTH_KEY) !== "1") return json({ message: "Unauthorized" }, 401);
    return json(demoUser());
  }
  if (path === "/api/user/role" && method === "POST") {
    localStorage.setItem(AUTH_KEY, "1");
    localStorage.setItem(ROLE_KEY, body.role);
    return json(demoUser());
  }
  if (path === "/api/procedures") return json(procedures);
  if (path === "/api/procedures/search") {
    const q = (url.searchParams.get("q") || "").toLowerCase();
    return json(procedures.filter((p) => p.description.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)));
  }
  if (path === "/api/authorizations" && method === "GET") {
    return json(authorizations.map(enriched));
  }
  if (path === "/api/authorizations" && method === "POST") {
    const procedure = procedures.find((p) => p.id === body.procedureId);
    const patient = patients.find((p) => p.memberId === body.patientMemberId) ?? patients[0];
    const auth: DemoAuth = {
      id: `demo-auth-${String(authorizations.length + 1).padStart(3, "0")}`,
      patientId: patient.id, providerId: "prov-demo",
      procedureId: body.procedureId, status: "pending",
      urgency: body.urgency || "routine",
      clinicalJustification: body.clinicalJustification || "",
      diagnosisCodes: body.diagnosisCodes || [],
      requestedDate: body.requestedDate ? new Date(body.requestedDate).toISOString() : new Date().toISOString(),
      serviceDate: body.serviceDate ? new Date(body.serviceDate).toISOString() : null,
      submittedAt: new Date().toISOString(), reviewedAt: null, reviewedBy: null, reviewNotes: null,
      aiAnalysis: ai(76, "Demo AI analysis: documentation appears complete and guideline-aligned."),
      estimatedCost: procedure?.typicalCost ?? null, patientResponsibility: null,
      x12Envelope: "ISA*00*          *00*          *ZZ*CARESYNC       *ZZ*PAYER          *~ST*278*0001*005010X217~ (demo sample)",
      fhirClaim: { resourceType: "Claim", status: "active", use: "preauthorization" },
    };
    authorizations.unshift(auth);
    return json(auth);
  }

  const detailMatch = path.match(/^\/api\/authorizations\/([^/]+)$/);
  if (detailMatch && method === "GET") {
    const auth = authorizations.find((a) => a.id === detailMatch[1]);
    if (!auth) return json({ message: "Authorization not found" }, 404);
    return json({
      authorization: auth,
      patient: patients.find((p) => p.id === auth.patientId),
      procedure: procedures.find((p) => p.id === auth.procedureId),
      activities: activitiesFor(auth),
    });
  }
  const aiMatch = path.match(/^\/api\/authorizations\/([^/]+)\/ai-analysis$/);
  if (aiMatch) {
    const auth = authorizations.find((a) => a.id === aiMatch[1]);
    return auth ? json({ aiAnalysis: auth.aiAnalysis }) : json({ message: "Not found" }, 404);
  }
  const statusMatch = path.match(/^\/api\/authorizations\/([^/]+)\/status$/);
  if (statusMatch && method === "PATCH") {
    const auth = authorizations.find((a) => a.id === statusMatch[1]);
    if (!auth) return json({ message: "Authorization not found" }, 404);
    auth.status = body.status;
    auth.reviewNotes = body.reviewNotes ?? auth.reviewNotes;
    auth.reviewedAt = new Date().toISOString();
    return json(auth);
  }
  const x12Match = path.match(/^\/api\/authorizations\/([^/]+)\/export\/x12$/);
  if (x12Match) {
    const auth = authorizations.find((a) => a.id === x12Match[1]);
    return new Response(auth?.x12Envelope ?? "No X12 envelope (demo)", {
      status: auth?.x12Envelope ? 200 : 404, headers: { "Content-Type": "text/plain" },
    });
  }

  const eligMatch = path.match(/^\/api\/eligibility\/([^/]+)$/);
  if (eligMatch) {
    const auth = authorizations.find((a) => a.id === eligMatch[1]);
    if (!auth) return json({ message: "Eligibility check not yet available" }, 404);
    const patient = patients.find((p) => p.id === auth.patientId)!;
    const deductibleRemaining = Math.max(0, Number(patient.deductible) - Number(patient.deductibleMet));
    const oopRemaining = Math.max(0, Number(patient.outOfPocketMax) - Number(patient.outOfPocketMet));
    return json({
      id: `elig-${auth.id}`, authorizationId: auth.id, patientId: patient.id,
      payerId: patient.insuranceProvider, responsePayload: { demo: true },
      copay: "40.00", deductibleRemaining: deductibleRemaining.toFixed(2),
      oopRemaining: oopRemaining.toFixed(2), coverageStatus: "Active",
      planName: patient.insurancePlan, coverageEffectiveDate: "2026-01-01",
      isSandbox: true, checkedAt: hoursAgo(2),
    });
  }
  const cobMatch = path.match(/^\/api\/cob\/([^/]+)$/);
  if (cobMatch) {
    const auth = authorizations.find((a) => a.id === cobMatch[1]);
    if (!auth) return json({ message: "COB record not yet available" }, 404);
    const patient = patients.find((p) => p.id === auth.patientId)!;
    const rankedPayers = [
      { rank: "Primary", payerId: patient.insuranceProvider, payerName: patient.insuranceProvider, groupNumber: "GRP-88412", memberId: patient.memberId },
      { rank: "Secondary", payerId: "Aetna", payerName: "Aetna (spouse plan)", groupNumber: "GRP-22107", memberId: "MBR-209311" },
    ];
    return json({
      id: `cob-${auth.id}`, authorizationId: auth.id, patientId: patient.id,
      rankedPayers, primaryPayerId: patient.insuranceProvider,
      secondaryPayerId: "Aetna", tertiaryPayerId: null,
      isSandbox: true, checkedAt: hoursAgo(2),
    });
  }
  if (path.startsWith("/api/fhir/r4/Claim/")) {
    const auth = authorizations.find((a) => a.id === path.split("/").pop());
    return auth?.fhirClaim ? json(auth.fhirClaim) : json({ message: "FHIR Claim not yet generated" }, 404);
  }
  if (path === "/api/admin/kpi") {
    const count = (s: string) => authorizations.filter((a) => a.status === s).length;
    const decided = count("approved") + count("denied");
    return json({
      totalThisMonth: 148, pendingCount: count("pending"),
      approvedCount: 96, deniedCount: 17, inProgressCount: count("in_progress"),
      denialRate: decided ? Math.round((17 / 113) * 1000) / 10 : 0,
      avgCycleTimeDays: 2.4, totalEstimatedSavings: 284500, activePatientsCount: 312,
    });
  }
  if (path === "/api/admin/audit-log") {
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get("limit") || "20")));
    const actionType = url.searchParams.get("actionType") || undefined;
    let entries = authorizations.flatMap((auth) =>
      activitiesFor(auth).map((act) => ({
        ...act,
        actorEmail: act.performedBy === "admin-demo" ? "admin@caresync.example"
          : act.performedBy ? "provider@caresync.example" : null,
        actorFirstName: act.performedBy === "admin-demo" ? "Priya" : act.performedBy ? "Marcus" : null,
        actorLastName: act.performedBy === "admin-demo" ? "Nair" : act.performedBy ? "Lee" : null,
        actorRole: act.performedBy === "admin-demo" ? "admin" : act.performedBy ? "provider" : null,
      })),
    ).sort((a, b) => b.performedAt.localeCompare(a.performedAt));
    if (actionType) entries = entries.filter((e) => e.type === actionType);
    const total = entries.length;
    return json({ entries: entries.slice((page - 1) * limit, page * limit), total });
  }

  return json({ message: `Demo: no mock for ${method} ${path}` }, 404);
}

export function installMockApi() {
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(rawUrl, window.location.origin);
    if (!url.pathname.startsWith("/api/")) return realFetch(input, init);
    const method = (init?.method || (input instanceof Request ? input.method : "GET")).toUpperCase();
    let bodyText = "";
    if (typeof init?.body === "string") bodyText = init.body;
    else if (input instanceof Request && method !== "GET") bodyText = await input.clone().text();
    // Small delay so loading states are visible, like a real API.
    await new Promise((r) => setTimeout(r, 250));
    return handleApi(method, url, bodyText);
  };

  // Plain <a href="/api/login"> etc. would leave the SPA (and break under
  // the /CareSync/ base path) — intercept them in demo mode.
  document.addEventListener("click", (e) => {
    const anchor = (e.target as HTMLElement).closest?.("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href") || "";
    if (href === "/api/login") {
      e.preventDefault();
      localStorage.setItem(AUTH_KEY, "1");
      const role = localStorage.getItem(ROLE_KEY);
      window.location.hash = role ? `#/${role}` : "#/";
      window.location.reload();
    } else if (href === "/api/logout") {
      e.preventDefault();
      localStorage.removeItem(AUTH_KEY);
      localStorage.removeItem(ROLE_KEY);
      window.location.hash = "#/";
      window.location.reload();
    } else if (href === "/select-role") {
      e.preventDefault();
      localStorage.removeItem(ROLE_KEY);
      window.location.hash = "#/select-role";
      window.location.reload();
    } else if (/^\/api\/authorizations\/[^/]+\/export\/x12$/.test(href)) {
      e.preventDefault();
      const id = href.split("/")[3];
      const auth = authorizations.find((a) => a.id === id);
      const blob = new Blob([auth?.x12Envelope ?? "Demo X12 278 sample"], { type: "text/plain" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `auth-${id}.x12`;
      a.click();
      URL.revokeObjectURL(a.href);
    }
  }, true);
}
