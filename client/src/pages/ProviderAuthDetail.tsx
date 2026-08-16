import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { AIPredictionCard } from "@/components/AIPredictionCard";
import { CareTimeline } from "@/components/CareTimeline";
import {
  ArrowLeft, User, Stethoscope, Calendar, Clock, AlertTriangle, FileText, Hash,
  Download, ShieldCheck, Users, Loader2,
} from "lucide-react";
import type { Authorization, Patient, Procedure, Activity, EligibilityCheck, CobRecord } from "@shared/schema";

interface AuthorizationDetails {
  authorization: Authorization;
  patient: Patient | undefined;
  procedure: Procedure | undefined;
  activities: Activity[];
}

function computeSLA(submittedAt: string | Date, urgency: string) {
  const submitted = new Date(submittedAt);
  const deadlineHours = urgency === "urgent" || urgency === "emergent" ? 72 : 168;
  const deadline = new Date(submitted.getTime() + deadlineHours * 60 * 60 * 1000);
  const now = new Date();
  const msRemaining = deadline.getTime() - now.getTime();

  if (msRemaining <= 0) {
    return { label: "Overdue", overdue: true, display: "Overdue" };
  }

  const hoursRemaining = Math.floor(msRemaining / (1000 * 60 * 60));
  const daysRemaining = Math.floor(hoursRemaining / 24);
  const hrs = hoursRemaining % 24;

  const display = daysRemaining > 0
    ? `${daysRemaining}d ${hrs}h remaining`
    : `${hoursRemaining}h remaining`;

  return { label: display, overdue: false, display, deadline };
}

function formatDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function formatDateShort(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function activityTypeLabel(type: string) {
  const map: Record<string, string> = {
    submitted: "Submitted",
    reviewed: "Reviewed",
    approved: "Approved",
    denied: "Denied",
    ai_analyzed: "AI Analysis Complete",
    updated: "Updated",
    document_uploaded: "Document Uploaded",
    eligibility_checked: "Eligibility Verified",
    cob_discovered: "COB Discovery Complete",
  };
  return map[type] || type;
}

export default function ProviderAuthDetail() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  // Main authorization details — poll until AI analysis is populated
  const { data, isLoading, isError } = useQuery<AuthorizationDetails>({
    queryKey: ["/api/authorizations", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/authorizations/${params.id}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load authorization");
      return res.json();
    },
    refetchInterval: (query) => {
      // Keep polling every 3s until aiAnalysis arrives
      const data = query.state.data;
      if (!data?.authorization?.aiAnalysis) return 3000;
      return false;
    },
  });

  // Eligibility check — poll until available
  const { data: eligibility } = useQuery<EligibilityCheck>({
    queryKey: ["/api/eligibility", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/eligibility/${params.id}`, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load eligibility");
      return res.json();
    },
    enabled: !!params.id,
    refetchInterval: (query) => (!query.state.data ? 3000 : false),
    retry: false,
  });

  // COB record — poll until available
  const { data: cob } = useQuery<CobRecord>({
    queryKey: ["/api/cob", params.id],
    queryFn: async () => {
      const res = await fetch(`/api/cob/${params.id}`, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load COB");
      return res.json();
    },
    enabled: !!params.id,
    refetchInterval: (query) => (!query.state.data ? 3000 : false),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Loading authorization...</p>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <AlertTriangle className="h-10 w-10 text-muted-foreground" />
        <p className="text-muted-foreground">Authorization not found or access denied.</p>
        <Button variant="outline" onClick={() => setLocation("/provider")} data-testid="button-back-error">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const { authorization: auth, patient, procedure, activities } = data;
  const sla = computeSLA(auth.submittedAt, auth.urgency);

  const aiAnalysis = auth.aiAnalysis as {
    approvalLikelihood?: number;
    reasoning?: string;
    riskFactors?: string[];
    missingDocFlags?: string[];
    alternatives?: Array<{ procedure: string; cost: number; savings: number }>;
    costNarrative?: string;
  } | null;

  const cobPayers = (cob?.rankedPayers ?? []) as Array<{
    rank: string;
    payerId: string;
    payerName: string;
    groupNumber?: string;
    memberId?: string;
  }>;

  const timelineEvents = activities.map((act, i) => ({
    id: act.id,
    date: formatDateShort(act.performedAt),
    title: activityTypeLabel(act.type),
    description: act.description,
    status: i === 0 ? ("current" as const) : ("completed" as const),
  }));

  if (timelineEvents.length === 0) {
    timelineEvents.push({
      id: "init",
      date: formatDateShort(auth.submittedAt),
      title: "Submitted",
      description: "Authorization request submitted for review.",
      status: "current" as const,
    });
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLocation("/provider")}
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-semibold truncate">
            {procedure?.description ?? "Authorization Detail"}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {procedure?.code && <span className="font-mono mr-2">{procedure.code}</span>}
            Submitted {formatDateShort(auth.submittedAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {auth.x12Envelope && (
            <Button
              variant="outline"
              size="sm"
              asChild
              data-testid="button-download-x12"
            >
              <a
                href={`/api/authorizations/${auth.id}/export/x12`}
                download={`auth-${auth.id}.x12`}
              >
                <Download className="h-4 w-4 mr-1" />
                X12 278
              </a>
            </Button>
          )}
          <StatusBadge status={auth.status as any} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Patient Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-muted-foreground" />
                Patient Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Member ID</dt>
                  <dd className="font-mono mt-0.5" data-testid="text-member-id">{patient?.memberId ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Insurance</dt>
                  <dd className="mt-0.5">{patient?.insuranceProvider ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Plan</dt>
                  <dd className="mt-0.5">{patient?.insurancePlan ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Date of Birth</dt>
                  <dd className="mt-0.5">{patient?.dateOfBirth ?? "—"}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {/* Eligibility panel (Task #10) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                Eligibility Verification
                {eligibility?.isSandbox && (
                  <Badge variant="outline" className="text-xs ml-1">Demo</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Real-time coverage data via Availity clearinghouse
              </CardDescription>
            </CardHeader>
            <CardContent>
              {eligibility ? (
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Coverage Status</dt>
                    <dd className="mt-0.5 capitalize font-medium text-green-600 dark:text-green-400">
                      {eligibility.coverageStatus ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Plan</dt>
                    <dd className="mt-0.5">{eligibility.planName ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Copay</dt>
                    <dd className="mt-0.5">${Number(eligibility.copay ?? 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Deductible Remaining</dt>
                    <dd className="mt-0.5">${Number(eligibility.deductibleRemaining ?? 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">OOP Remaining</dt>
                    <dd className="mt-0.5">${Number(eligibility.oopRemaining ?? 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Coverage Effective</dt>
                    <dd className="mt-0.5">{eligibility.coverageEffectiveDate ?? "—"}</dd>
                  </div>
                </dl>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking eligibility via clearinghouse…
                </div>
              )}
            </CardContent>
          </Card>

          {/* COB panel (Task #11) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-muted-foreground" />
                Coordination of Benefits
                {cob?.isSandbox && (
                  <Badge variant="outline" className="text-xs ml-1">Demo</Badge>
                )}
              </CardTitle>
              <CardDescription>
                Payer ranking order for this patient's coverage
              </CardDescription>
            </CardHeader>
            <CardContent>
              {cob ? (
                <div className="space-y-2">
                  {cobPayers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No payer ranking data found.</p>
                  ) : (
                    cobPayers.map((payer, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-md border border-card-border">
                        <Badge
                          variant={payer.rank === "primary" ? "default" : "secondary"}
                          className="capitalize shrink-0 w-20 justify-center"
                        >
                          {payer.rank}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">{payer.payerName}</div>
                          {payer.groupNumber && (
                            <div className="text-xs text-muted-foreground">Group: {payer.groupNumber}</div>
                          )}
                        </div>
                        <div className="text-xs font-mono text-muted-foreground">{payer.payerId}</div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Discovering coordination of benefits…
                </div>
              )}
            </CardContent>
          </Card>

          {/* Procedure Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="h-4 w-4 text-muted-foreground" />
                Procedure Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Code</dt>
                  <dd className="font-mono mt-0.5">{procedure?.code ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Category</dt>
                  <dd className="mt-0.5">{procedure?.category ?? "—"}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Description</dt>
                  <dd className="mt-0.5">{procedure?.description ?? "—"}</dd>
                </div>
                {procedure?.typicalCost && (
                  <div>
                    <dt className="text-muted-foreground">Typical Cost</dt>
                    <dd className="mt-0.5">${Number(procedure.typicalCost).toLocaleString()}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted-foreground">Urgency</dt>
                  <dd className="mt-0.5 capitalize">{auth.urgency}</dd>
                </div>
              </dl>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-sm font-medium">Diagnosis Codes (ICD-10)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {auth.diagnosisCodes.map((code) => (
                    <span
                      key={code}
                      className="text-xs font-mono px-2 py-1 bg-muted rounded-md"
                      data-testid={`badge-diagnosis-${code}`}
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Clinical Justification */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Clinical Justification
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap" data-testid="text-clinical-justification">
                {auth.clinicalJustification}
              </p>
            </CardContent>
          </Card>

          {auth.reviewNotes && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  Review Notes
                </CardTitle>
                <CardDescription>
                  Reviewed on {formatDate(auth.reviewedAt)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap" data-testid="text-review-notes">
                  {auth.reviewNotes}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {/* SLA Compliance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4 text-muted-foreground" />
                CMS SLA Compliance
              </CardTitle>
              <CardDescription>
                {auth.urgency === "urgent" || auth.urgency === "emergent" ? "72-hour urgent deadline" : "7-day standard deadline"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className={`text-sm font-medium ${sla.overdue ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`} data-testid="text-sla-status">
                {sla.overdue ? (
                  <span className="flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4" />
                    Overdue
                  </span>
                ) : sla.display}
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Submitted</dt>
                  <dd>{formatDateShort(auth.submittedAt)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Requested</dt>
                  <dd>{formatDateShort(auth.requestedDate)}</dd>
                </div>
                {auth.serviceDate && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Service Date</dt>
                    <dd>{formatDateShort(auth.serviceDate)}</dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>

          {/* AI Prediction Card */}
          {aiAnalysis && typeof aiAnalysis.approvalLikelihood === "number" ? (
            <AIPredictionCard
              approvalLikelihood={aiAnalysis.approvalLikelihood}
              reasoning={aiAnalysis.reasoning ?? "No reasoning available."}
              riskFactors={aiAnalysis.riskFactors}
              missingDocFlags={aiAnalysis.missingDocFlags}
              alternatives={aiAnalysis.alternatives}
            />
          ) : (
            <Card data-testid="card-ai-pending">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Loader2 className="h-5 w-5 text-primary animate-spin" />
                  <CardTitle className="text-base">AI Analysis</CardTitle>
                </div>
                <CardDescription>Running GPT-4 analysis…</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-muted rounded animate-pulse" />
                  <div className="h-3 bg-muted rounded animate-pulse w-4/5" />
                  <div className="h-3 bg-muted rounded animate-pulse w-3/5" />
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Approval prediction, risk factors, and documentation flags will appear here within a few seconds.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Activity Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Activity Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <CareTimeline events={timelineEvents} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
