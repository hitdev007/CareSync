import { useQuery } from "@tanstack/react-query";
import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Clock, CheckCircle2, XCircle, Search, FileText, AlertTriangle, InboxIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import type { AuthorizationListItem } from "@shared/schema";

type AuthStatus = "approved" | "pending" | "denied" | "in_progress";

const urgencyBadgeConfig: Record<string, { label: string; className: string }> = {
  routine: {
    label: "Routine",
    className: "bg-muted text-muted-foreground border-border",
  },
  urgent: {
    label: "Urgent",
    className: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  emergent: {
    label: "Emergent",
    className: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
};

function computeSLAStatus(submittedAt: string | Date, urgency: string): {
  display: string;
  overdue: boolean;
} {
  const submitted = new Date(submittedAt);
  const deadlineHours = urgency === "urgent" || urgency === "emergent" ? 72 : 168;
  const deadline = new Date(submitted.getTime() + deadlineHours * 60 * 60 * 1000);
  const now = new Date();
  const msRemaining = deadline.getTime() - now.getTime();

  if (msRemaining <= 0) {
    return { display: "Overdue", overdue: true };
  }

  const hoursRemaining = Math.floor(msRemaining / (1000 * 60 * 60));
  const daysRemaining = Math.floor(hoursRemaining / 24);
  const hrs = hoursRemaining % 24;

  const display = daysRemaining > 0
    ? `${daysRemaining}d ${hrs}h left`
    : `${hoursRemaining}h left`;

  return { display, overdue: false };
}

function formatDateShort(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function daysElapsed(d: string | Date): number {
  return Math.floor((Date.now() - new Date(d).getTime()) / (1000 * 60 * 60 * 24));
}

export default function ProviderDashboard() {
  const [searchQuery, setSearchQuery] = useState("");
  const [, setLocation] = useLocation();

  const { data: authorizations = [], isLoading } = useQuery<AuthorizationListItem[]>({
    queryKey: ["/api/authorizations"],
  });

  const summary = useMemo(() => ({
    total: authorizations.length,
    pending: authorizations.filter(a => a.status === "pending").length,
    approved: authorizations.filter(a => a.status === "approved").length,
    denied: authorizations.filter(a => a.status === "denied").length,
  }), [authorizations]);

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return authorizations;
    const q = searchQuery.toLowerCase();
    return authorizations.filter(a =>
      (a.patientMemberId ?? "").toLowerCase().includes(q) ||
      (a.procedureDescription ?? "").toLowerCase().includes(q) ||
      (a.procedureCode ?? "").toLowerCase().includes(q) ||
      a.urgency.toLowerCase().includes(q) ||
      a.status.toLowerCase().includes(q)
    );
  }, [authorizations, searchQuery]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Provider Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Manage patient authorizations and care coordination
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Submitted"
          value={isLoading ? "—" : summary.total}
          icon={Users}
          description="All time"
        />
        <MetricCard
          title="Pending Review"
          value={isLoading ? "—" : summary.pending}
          icon={Clock}
          description="Awaiting decision"
        />
        <MetricCard
          title="Approved"
          value={isLoading ? "—" : summary.approved}
          icon={CheckCircle2}
          description="Authorization granted"
        />
        <MetricCard
          title="Denied"
          value={isLoading ? "—" : summary.denied}
          icon={XCircle}
          description="Authorization denied"
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by patient ID, procedure, status..."
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-patients"
          />
        </div>
        <Button
          onClick={() => setLocation("/provider/submit")}
          data-testid="button-submit-authorization"
        >
          <FileText className="h-4 w-4 mr-2" />
          Submit Authorization
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Authorization Queue</CardTitle>
          <CardDescription>
            Track and manage prior authorization requests
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="border border-card-border rounded-md p-4 animate-pulse"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/3" />
                      <div className="h-3 bg-muted rounded w-1/2" />
                      <div className="h-3 bg-muted rounded w-1/4" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-6 bg-muted rounded w-20" />
                      <div className="h-8 bg-muted rounded w-24" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
              <InboxIcon className="h-10 w-10 text-muted-foreground" />
              <p className="font-medium">No authorizations yet</p>
              <p className="text-sm text-muted-foreground">
                {searchQuery
                  ? "No results match your search."
                  : "Submit your first prior authorization request to get started."}
              </p>
              {!searchQuery && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setLocation("/provider/submit")}
                  data-testid="button-empty-submit"
                >
                  Submit Authorization
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((auth) => {
                const sla = computeSLAStatus(auth.submittedAt, auth.urgency);
                const elapsed = daysElapsed(auth.submittedAt);
                const isActive = auth.status === "pending" || auth.status === "in_progress";
                const urgencyCfg = urgencyBadgeConfig[auth.urgency] ?? urgencyBadgeConfig.routine;

                return (
                  <div
                    key={auth.id}
                    className="border border-card-border rounded-md p-4 hover-elevate"
                    data-testid={`card-authorization-${auth.id}`}
                  >
                    <div className="flex items-start justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">
                            {auth.patientMemberId
                              ? `Member: ${auth.patientMemberId}`
                              : "Patient unknown"}
                          </span>
                          <Badge
                            variant="outline"
                            className={urgencyCfg.className}
                            data-testid={`badge-urgency-${auth.id}`}
                          >
                            {urgencyCfg.label}
                          </Badge>
                        </div>

                        <div className="text-sm text-muted-foreground">
                          {auth.procedureCode && (
                            <span className="font-mono mr-2">{auth.procedureCode}</span>
                          )}
                          {auth.procedureDescription ?? "Unknown procedure"}
                        </div>

                        {auth.procedureCategory && (
                          <div className="text-xs text-muted-foreground">
                            {auth.procedureCategory}
                          </div>
                        )}

                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          <span>Submitted: {formatDateShort(auth.submittedAt)}</span>
                          <span>•</span>
                          <span>{elapsed === 0 ? "Today" : `${elapsed}d ago`}</span>
                          {isActive && (
                            <>
                              <span>•</span>
                              <span
                                className={`flex items-center gap-1 font-medium ${sla.overdue ? "text-red-600 dark:text-red-400" : "text-muted-foreground"}`}
                                data-testid={`text-sla-${auth.id}`}
                              >
                                {sla.overdue && <AlertTriangle className="h-3 w-3" />}
                                {sla.display}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <StatusBadge status={auth.status as AuthStatus} />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setLocation(`/provider/authorization/${auth.id}`)}
                          data-testid={`button-view-${auth.id}`}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
