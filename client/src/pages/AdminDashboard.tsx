import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ClipboardList,
  TrendingUp,
  Users,
  DollarSign,
  Clock,
  Shield,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

interface AdminKPI {
  totalThisMonth: number;
  pendingCount: number;
  approvedCount: number;
  deniedCount: number;
  inProgressCount: number;
  denialRate: number;
  avgCycleTimeDays: number;
  totalEstimatedSavings: number;
  activePatientsCount: number;
}

interface AuditEntry {
  id: string;
  authorizationId: string;
  type: string;
  description: string;
  performedBy: string | null;
  performedAt: string;
  metadata: any;
  hash: string | null;
  actorEmail: string | null;
  actorFirstName: string | null;
  actorLastName: string | null;
  actorRole: string | null;
}

interface AuditLogResponse {
  entries: AuditEntry[];
  total: number;
}

interface Authorization {
  id: string;
  patientId: string;
  providerId: string;
  procedureId: string;
  status: string;
  urgency: string;
  clinicalJustification: string;
  diagnosisCodes: string[];
  requestedDate: string;
  serviceDate: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  estimatedCost: string | null;
  aiAnalysis: any;
}

type AuthStatus = "approved" | "pending" | "denied" | "in_progress";
const VALID_STATUSES: AuthStatus[] = ["approved", "pending", "denied", "in_progress"];

function normalizeStatus(status: string): AuthStatus {
  return VALID_STATUSES.includes(status as AuthStatus) ? (status as AuthStatus) : "pending";
}

const ACTION_TYPES = [
  { value: "all", label: "All Actions" },
  { value: "submitted", label: "Submitted" },
  { value: "approved", label: "Approved" },
  { value: "denied", label: "Denied" },
  { value: "reviewed", label: "Reviewed" },
  { value: "ai_analyzed", label: "AI Analyzed" },
];

function formatActorName(entry: AuditEntry) {
  if (entry.actorFirstName || entry.actorLastName) {
    return `${entry.actorFirstName || ""} ${entry.actorLastName || ""}`.trim();
  }
  if (entry.actorEmail) return entry.actorEmail;
  if (entry.performedBy) return entry.performedBy.substring(0, 12) + "…";
  return "System";
}

function formatActionType(type: string) {
  return type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function truncateHash(hash: string | null) {
  if (!hash) return "—";
  return hash.substring(0, 8).toUpperCase() + "…";
}

function getSlaStatus(auth: Authorization) {
  const submitted = new Date(auth.submittedAt);
  const now = new Date();
  const elapsedHours = (now.getTime() - submitted.getTime()) / (1000 * 60 * 60);
  const limitHours = auth.urgency === "urgent" ? 72 : 168;
  const remainingHours = limitHours - elapsedHours;

  if (auth.status === "approved" || auth.status === "denied") return null;
  if (remainingHours <= 0) return { label: "Overdue", color: "text-red-600 dark:text-red-400" };
  if (remainingHours < 24) return { label: `${Math.ceil(remainingHours)}h left`, color: "text-amber-600 dark:text-amber-400" };
  return { label: `${Math.ceil(remainingHours / 24)}d left`, color: "text-muted-foreground" };
}

function KPISkeletons() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-8 w-20 mb-2" />
            <Skeleton className="h-3 w-24" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [auditPage, setAuditPage] = useState(1);
  const [auditActionType, setAuditActionType] = useState("all");
  const [auditStartDate, setAuditStartDate] = useState("");
  const [auditEndDate, setAuditEndDate] = useState("");
  const AUDIT_LIMIT = 15;

  const { data: kpi, isLoading: kpiLoading } = useQuery<AdminKPI>({
    queryKey: ["/api/admin/kpi"],
  });

  const { data: authorizationsData, isLoading: authLoading } = useQuery<Authorization[]>({
    queryKey: ["/api/authorizations"],
  });

  const auditQueryKey = [
    "/api/admin/audit-log",
    auditPage,
    auditActionType,
    auditStartDate,
    auditEndDate,
  ];

  const auditUrl = `/api/admin/audit-log?page=${auditPage}&limit=${AUDIT_LIMIT}${
    auditActionType !== "all" ? `&actionType=${auditActionType}` : ""
  }${auditStartDate ? `&startDate=${auditStartDate}` : ""}${
    auditEndDate ? `&endDate=${auditEndDate}` : ""
  }`;

  const { data: auditLog, isLoading: auditLoading } = useQuery<AuditLogResponse>({
    queryKey: auditQueryKey,
    queryFn: () => fetch(auditUrl, { credentials: "include" }).then((r) => r.json()),
  });

  const totalAuditPages = auditLog ? Math.ceil(auditLog.total / AUDIT_LIMIT) : 1;

  const authorizations = authorizationsData || [];
  const pendingAuths = authorizations.filter((a) => a.status === "pending");
  const inProgressAuths = authorizations.filter((a) => a.status === "in_progress");
  const overdueAuths = authorizations.filter((a) => {
    if (a.status !== "pending" && a.status !== "in_progress") return false;
    const submitted = new Date(a.submittedAt);
    const elapsed = (Date.now() - submitted.getTime()) / (1000 * 60 * 60);
    return elapsed > (a.urgency === "urgent" ? 72 : 168);
  });

  function handleAuditFilter() {
    setAuditPage(1);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Care coordination, authorization management, and compliance overview
        </p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList data-testid="tabs-admin">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="queue" data-testid="tab-queue">
            Authorization Queue
            {pendingAuths.length > 0 && (
              <Badge variant="outline" className="ml-2 text-xs">
                {pendingAuths.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="audit" data-testid="tab-audit">Audit Log</TabsTrigger>
        </TabsList>

        {/* ── OVERVIEW TAB ── */}
        <TabsContent value="overview" className="space-y-6 mt-4">
          {kpiLoading ? (
            <KPISkeletons />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <MetricCard
                title="Authorizations This Month"
                value={kpi?.totalThisMonth ?? 0}
                icon={ClipboardList}
                description="Total submitted"
              />
              <MetricCard
                title="Approval Rate"
                value={
                  kpi
                    ? kpi.approvedCount + kpi.deniedCount === 0
                      ? "—"
                      : `${Math.round(
                          (kpi.approvedCount / (kpi.approvedCount + kpi.deniedCount)) * 100
                        )}%`
                    : "—"
                }
                icon={TrendingUp}
                description={kpi ? `${kpi.denialRate}% denial rate` : ""}
                trend={
                  kpi && kpi.approvedCount + kpi.deniedCount > 0
                    ? {
                        value: `${kpi.approvedCount} approved · ${kpi.deniedCount} denied`,
                        positive: kpi.denialRate < 20,
                      }
                    : undefined
                }
              />
              <MetricCard
                title="Active Patients"
                value={kpi?.activePatientsCount ?? 0}
                icon={Users}
                description="With pending authorizations"
              />
              <MetricCard
                title="Est. Savings (Alternatives)"
                value={
                  kpi
                    ? kpi.totalEstimatedSavings > 0
                      ? `$${(kpi.totalEstimatedSavings / 1000).toFixed(1)}K`
                      : "$0"
                    : "—"
                }
                icon={DollarSign}
                description="From AI-suggested alternatives"
                trend={
                  kpi && kpi.totalEstimatedSavings > 0
                    ? { value: "Via cost-effective alternatives", positive: true }
                    : undefined
                }
              />
            </div>
          )}

          {/* Secondary KPI row */}
          {!kpiLoading && kpi && (
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Avg Cycle Time
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-semibold" data-testid="text-avg-cycle-time">
                    {kpi.avgCycleTimeDays > 0 ? `${kpi.avgCycleTimeDays}d` : "—"}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    CMS target: ≤1 day urgent · ≤7 day standard
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Shield className="h-4 w-4" /> CMS Compliance
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-semibold ${
                      overdueAuths.length === 0
                        ? "text-green-600 dark:text-green-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                    data-testid="text-overdue-count"
                  >
                    {overdueAuths.length === 0 ? "On track" : `${overdueAuths.length} overdue`}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    CMS-0057-F SLA monitoring
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Status Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    { label: "Pending", count: kpi.pendingCount, color: "bg-amber-500" },
                    { label: "Approved", count: kpi.approvedCount, color: "bg-green-500" },
                    { label: "Denied", count: kpi.deniedCount, color: "bg-red-500" },
                    { label: "In Progress", count: kpi.inProgressCount, color: "bg-cyan-500" },
                  ].map((s) => {
                    const total =
                      kpi.pendingCount + kpi.approvedCount + kpi.deniedCount + kpi.inProgressCount;
                    const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                    return (
                      <div key={s.label} className="flex items-center gap-2 text-sm">
                        <div className={`h-2 w-2 rounded-full ${s.color}`} />
                        <span className="flex-1 text-muted-foreground">{s.label}</span>
                        <span className="font-medium">{s.count}</span>
                        <span className="text-xs text-muted-foreground w-8 text-right">{pct}%</span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* ── AUTHORIZATION QUEUE TAB ── */}
        <TabsContent value="queue" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Authorization Queue</CardTitle>
              <CardDescription>
                All authorization requests across the system with CMS-0057-F SLA indicators
              </CardDescription>
            </CardHeader>
            <CardContent>
              {authLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-md" />
                  ))}
                </div>
              ) : authorizations.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No authorizations yet</p>
                  <p className="text-sm mt-1">Submitted requests will appear here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {authorizations.map((auth) => {
                    const sla = getSlaStatus(auth);
                    return (
                      <div
                        key={auth.id}
                        className="border border-border rounded-md p-4 hover-elevate"
                        data-testid={`card-auth-${auth.id}`}
                      >
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div className="flex-1 space-y-2 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs text-muted-foreground">
                                {auth.id.substring(0, 8).toUpperCase()}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-xs capitalize"
                                data-testid={`badge-urgency-${auth.id}`}
                              >
                                {auth.urgency}
                              </Badge>
                              {sla && (
                                <span className={`text-xs font-medium ${sla.color}`}>
                                  {sla.label}
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                              <div>
                                <div className="text-xs text-muted-foreground">Submitted</div>
                                <div className="font-medium">
                                  {new Date(auth.submittedAt).toLocaleDateString()}
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-muted-foreground">Urgency</div>
                                <div className="font-medium capitalize">{auth.urgency}</div>
                              </div>
                              {auth.estimatedCost && (
                                <div>
                                  <div className="text-xs text-muted-foreground">Est. Cost</div>
                                  <div className="font-medium">
                                    ${parseFloat(auth.estimatedCost).toLocaleString()}
                                  </div>
                                </div>
                              )}
                              {auth.aiAnalysis?.approvalProbability !== undefined && (
                                <div>
                                  <div className="text-xs text-muted-foreground">AI Score</div>
                                  <div
                                    className={`font-semibold ${
                                      auth.aiAnalysis.approvalProbability >= 75
                                        ? "text-green-600 dark:text-green-400"
                                        : auth.aiAnalysis.approvalProbability >= 50
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-red-600 dark:text-red-400"
                                    }`}
                                  >
                                    {auth.aiAnalysis.approvalProbability}%
                                  </div>
                                </div>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {auth.clinicalJustification}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <StatusBadge status={normalizeStatus(auth.status)} />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── AUDIT LOG TAB ── */}
        <TabsContent value="audit" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Immutable Audit Log
              </CardTitle>
              <CardDescription>
                Append-only activity trail for federal compliance and CMS-0057-F reporting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                <Select
                  value={auditActionType}
                  onValueChange={(v) => { setAuditActionType(v); handleAuditFilter(); }}
                >
                  <SelectTrigger className="w-44" data-testid="select-audit-action-type">
                    <SelectValue placeholder="Action type" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_TYPES.map((a) => (
                      <SelectItem key={a.value} value={a.value}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="date"
                  value={auditStartDate}
                  onChange={(e) => { setAuditStartDate(e.target.value); handleAuditFilter(); }}
                  className="w-40"
                  data-testid="input-audit-start-date"
                />
                <span className="text-muted-foreground text-sm">to</span>
                <Input
                  type="date"
                  value={auditEndDate}
                  onChange={(e) => { setAuditEndDate(e.target.value); handleAuditFilter(); }}
                  className="w-40"
                  data-testid="input-audit-end-date"
                />
                {(auditActionType !== "all" || auditStartDate || auditEndDate) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setAuditActionType("all"); setAuditStartDate(""); setAuditEndDate(""); setAuditPage(1); }}
                    data-testid="button-clear-filters"
                  >
                    Clear
                  </Button>
                )}
              </div>

              {/* Table */}
              {auditLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-md" />
                  ))}
                </div>
              ) : !auditLog || auditLog.entries.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Shield className="h-10 w-10 mx-auto mb-3 opacity-40" />
                  <p className="font-medium">No audit entries found</p>
                  <p className="text-sm mt-1">Activity will appear here as actions are performed</p>
                </div>
              ) : (
                <>
                  <div className="rounded-md border border-border overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/50 border-b border-border">
                          <th className="text-left px-4 py-3 font-medium text-muted-foreground">Timestamp</th>
                          <th className="text-left px-4 py-3 font-medium text-muted-foreground">Actor</th>
                          <th className="text-left px-4 py-3 font-medium text-muted-foreground">Action</th>
                          <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden md:table-cell">Auth Ref</th>
                          <th className="text-left px-4 py-3 font-medium text-muted-foreground hidden lg:table-cell">Hash</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLog.entries.map((entry, idx) => (
                          <tr
                            key={entry.id}
                            className="border-b border-border last:border-0 hover-elevate"
                            data-testid={`row-audit-${entry.id}`}
                          >
                            <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                              <div>{new Date(entry.performedAt).toLocaleDateString()}</div>
                              <div className="text-xs">{new Date(entry.performedAt).toLocaleTimeString()}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium">{formatActorName(entry)}</div>
                              <div className="flex items-center gap-1 mt-0.5">
                                {entry.actorRole && (
                                  <span className="text-xs text-muted-foreground capitalize">{entry.actorRole}</span>
                                )}
                                {entry.actorEmail && entry.actorRole && (
                                  <span className="text-xs text-muted-foreground">·</span>
                                )}
                                {entry.actorEmail && (
                                  <span className="text-xs text-muted-foreground">{entry.actorEmail}</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="outline" className="capitalize text-xs" data-testid={`badge-action-${entry.id}`}>
                                {formatActionType(entry.type)}
                              </Badge>
                              <div className="text-xs text-muted-foreground mt-1 line-clamp-1 max-w-xs">
                                {entry.description}
                              </div>
                            </td>
                            <td className="px-4 py-3 hidden md:table-cell">
                              <span className="font-mono text-xs text-muted-foreground">
                                {entry.authorizationId.substring(0, 8).toUpperCase()}
                              </span>
                            </td>
                            <td className="px-4 py-3 hidden lg:table-cell">
                              <span className="font-mono text-xs text-muted-foreground" data-testid={`text-hash-${entry.id}`}>
                                {truncateHash(entry.hash)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-sm text-muted-foreground">
                      {auditLog.total} total entries · page {auditPage} of {totalAuditPages}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={auditPage <= 1}
                        onClick={() => setAuditPage((p) => p - 1)}
                        data-testid="button-audit-prev"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        disabled={auditPage >= totalAuditPages}
                        onClick={() => setAuditPage((p) => p + 1)}
                        data-testid="button-audit-next"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
