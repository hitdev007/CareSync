import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { CareTimeline } from "@/components/CareTimeline";
import { AIPredictionCard } from "@/components/AIPredictionCard";
import { CostBreakdown } from "@/components/CostBreakdown";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, DollarSign, Clock, Calendar, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthorizationListItem, EligibilityCheck, CobRecord } from "@shared/schema";

function formatDateShort(d: string | Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function PatientDashboard() {
  // Load real authorizations for this patient
  const { data: authorizations = [] } = useQuery<AuthorizationListItem[]>({
    queryKey: ["/api/authorizations"],
    queryFn: async () => {
      const res = await fetch("/api/authorizations", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load authorizations");
      return res.json();
    },
  });

  const mostRecentAuth = authorizations[0];

  // Eligibility for the most recent authorization
  const { data: eligibility } = useQuery<EligibilityCheck | null>({
    queryKey: ["/api/eligibility", mostRecentAuth?.id],
    queryFn: async () => {
      const res = await fetch(`/api/eligibility/${mostRecentAuth!.id}`, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load eligibility");
      return res.json();
    },
    enabled: !!mostRecentAuth?.id,
    refetchInterval: (query) => (!query.state.data ? 4000 : false),
    retry: false,
  });

  // COB for the most recent authorization
  const { data: cob } = useQuery<CobRecord | null>({
    queryKey: ["/api/cob", mostRecentAuth?.id],
    queryFn: async () => {
      const res = await fetch(`/api/cob/${mostRecentAuth!.id}`, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to load COB");
      return res.json();
    },
    enabled: !!mostRecentAuth?.id,
    refetchInterval: (query) => (!query.state.data ? 4000 : false),
    retry: false,
  });

  // Derive summary metrics
  const pendingCount = authorizations.filter((a) => a.status === "pending").length;
  const approvedCount = authorizations.filter((a) => a.status === "approved").length;

  // AI analysis from most recent auth
  const aiAnalysis = mostRecentAuth?.aiAnalysis as {
    approvalLikelihood?: number;
    reasoning?: string;
    riskFactors?: string[];
    missingDocFlags?: string[];
    alternatives?: Array<{ procedure: string; cost: number; savings: number }>;
    costNarrative?: string;
  } | null | undefined;

  // Cost breakdown from eligibility
  const procedureCost = mostRecentAuth?.estimatedCost
    ? Number(mostRecentAuth.estimatedCost)
    : 12500;
  const copay = eligibility ? Number(eligibility.copay ?? 0) : 40;
  const deductibleRemaining = eligibility ? Number(eligibility.deductibleRemaining ?? 0) : 850;
  const oopRemaining = eligibility ? Number(eligibility.oopRemaining ?? 0) : 2200;
  const outOfPocket = Math.min(procedureCost, copay + deductibleRemaining);
  const insuranceCoverage = procedureCost - outOfPocket;

  // Timeline from authorizations
  const timelineEvents = authorizations.slice(0, 4).map((auth, i) => ({
    id: auth.id,
    date: formatDateShort(auth.submittedAt),
    title: `${auth.procedureDescription ?? "Procedure"} — PA Submitted`,
    description: `Status: ${auth.status} • ${auth.patientInsuranceProvider ?? auth.procedureCategory ?? ""}`,
    status: (i === 0 ? "current" : "completed") as "current" | "completed" | "upcoming",
  }));

  const cobPayers = (cob?.rankedPayers ?? []) as Array<{
    rank: string;
    payerId: string;
    payerName: string;
    groupNumber?: string;
  }>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Care Journey Overview</h1>
        <p className="text-muted-foreground mt-1">
          Your prior authorization requests, coverage details, and cost estimates
        </p>
      </div>

      {/* KPI metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Pending Authorizations"
          value={pendingCount}
          icon={FileText}
          description="Awaiting review"
        />
        <MetricCard
          title="Approved"
          value={approvedCount}
          icon={ShieldCheck}
          description="This year"
        />
        <MetricCard
          title="OOP Remaining"
          value={eligibility ? `$${oopRemaining.toLocaleString()}` : "—"}
          icon={DollarSign}
          description={eligibility?.isSandbox ? "Demo estimate" : "Via clearinghouse"}
        />
        <MetricCard
          title="Total Authorizations"
          value={authorizations.length}
          icon={Calendar}
          description="All time"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          {/* Active Authorizations */}
          <Card>
            <CardHeader>
              <CardTitle>Active Authorizations</CardTitle>
              <CardDescription>
                Track your prior authorization requests
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {authorizations.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">
                  No authorizations yet. Your provider will submit one on your behalf.
                </p>
              ) : (
                authorizations.slice(0, 5).map((auth) => (
                  <div
                    key={auth.id}
                    className="border border-card-border rounded-md p-4 hover-elevate"
                    data-testid={`card-authorization-${auth.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{auth.procedureDescription ?? "Procedure"}</div>
                        <div className="text-sm text-muted-foreground mt-1">
                          {auth.patientInsuranceProvider} • {formatDateShort(auth.submittedAt)}
                        </div>
                      </div>
                      <StatusBadge status={auth.status as any} />
                    </div>
                    <div className="text-xs text-muted-foreground font-mono truncate">
                      {auth.id}
                    </div>
                  </div>
                ))
              )}
              {authorizations.length > 5 && (
                <Button variant="outline" className="w-full" data-testid="button-view-all-auth">
                  View all {authorizations.length} authorizations
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Cost breakdown */}
          <CostBreakdown
            procedureCost={procedureCost}
            insuranceCoverage={insuranceCoverage}
            outOfPocket={outOfPocket}
            deductible={deductibleRemaining}
            copay={copay}
          />

          {/* Eligibility summary */}
          {eligibility && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                  Coverage Details
                  {eligibility.isSandbox && (
                    <Badge variant="outline" className="text-xs ml-1">Demo</Badge>
                  )}
                </CardTitle>
                <CardDescription>{eligibility.planName}</CardDescription>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-muted-foreground">Coverage Status</dt>
                    <dd className="mt-0.5 capitalize font-medium text-green-600 dark:text-green-400">
                      {eligibility.coverageStatus}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Effective Date</dt>
                    <dd className="mt-0.5">{eligibility.coverageEffectiveDate ?? "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Your Copay</dt>
                    <dd className="mt-0.5">${Number(eligibility.copay ?? 0).toFixed(2)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">OOP Remaining</dt>
                    <dd className="mt-0.5">${Number(eligibility.oopRemaining ?? 0).toFixed(2)}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          )}

          {/* COB summary */}
          {cob && cobPayers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  Your Insurance Plans
                  {cob.isSandbox && (
                    <Badge variant="outline" className="text-xs ml-1">Demo</Badge>
                  )}
                </CardTitle>
                <CardDescription>Payer order for claims coordination</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {cobPayers.map((payer, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-muted/50">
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
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          {/* AI Prediction */}
          {aiAnalysis && typeof aiAnalysis.approvalLikelihood === "number" ? (
            <AIPredictionCard
              approvalLikelihood={aiAnalysis.approvalLikelihood}
              reasoning={aiAnalysis.reasoning ?? ""}
              riskFactors={aiAnalysis.riskFactors}
              missingDocFlags={aiAnalysis.missingDocFlags}
              alternatives={aiAnalysis.alternatives}
            />
          ) : mostRecentAuth ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI Analysis</CardTitle>
                <CardDescription>Generating approval prediction…</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-3 bg-muted rounded animate-pulse" />
                  <div className="h-3 bg-muted rounded animate-pulse w-4/5" />
                  <div className="h-3 bg-muted rounded animate-pulse w-3/5" />
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* AI cost narrative */}
          {aiAnalysis?.costNarrative && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                  Cost Estimate
                </CardTitle>
                <CardDescription>AI-generated based on your coverage</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {aiAnalysis.costNarrative}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Care timeline */}
          {timelineEvents.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Your Care Journey</CardTitle>
                <CardDescription>Timeline of your authorization history</CardDescription>
              </CardHeader>
              <CardContent>
                <CareTimeline events={timelineEvents} />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
