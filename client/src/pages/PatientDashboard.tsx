import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { CareTimeline } from "@/components/CareTimeline";
import { AIPredictionCard } from "@/components/AIPredictionCard";
import { CostBreakdown } from "@/components/CostBreakdown";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, DollarSign, Clock, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

//todo: remove mock functionality
const mockTimelineEvents = [
  {
    id: "1",
    date: "Oct 5, 2025",
    title: "Initial Consultation",
    description: "Met with Dr. Sarah Johnson for knee pain assessment",
    status: "completed" as const,
  },
  {
    id: "2",
    date: "Oct 8, 2025",
    title: "MRI Scan Completed",
    description: "Diagnostic imaging at Regional Medical Center",
    status: "completed" as const,
  },
  {
    id: "3",
    date: "Oct 10, 2025",
    title: "Prior Authorization Submitted",
    description: "Arthroscopic knee surgery - awaiting approval",
    status: "current" as const,
  },
  {
    id: "4",
    date: "Oct 15, 2025 (est.)",
    title: "Surgery Scheduled",
    description: "Pending authorization approval",
    status: "upcoming" as const,
  },
];

//todo: remove mock functionality
const mockAuthorizations = [
  {
    id: "AUTH-2025-001",
    procedure: "Arthroscopic Knee Surgery",
    provider: "Dr. Sarah Johnson",
    status: "pending" as const,
    submittedDate: "Oct 10, 2025",
  },
  {
    id: "AUTH-2025-002",
    procedure: "Physical Therapy (12 sessions)",
    provider: "Dr. Sarah Johnson",
    status: "approved" as const,
    submittedDate: "Oct 1, 2025",
  },
];

export default function PatientDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Welcome back, John</h1>
        <p className="text-muted-foreground mt-1">
          Here's an overview of your care journey and authorizations
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard 
          title="Pending Authorizations" 
          value={1}
          icon={FileText}
          description="Awaiting review"
        />
        <MetricCard 
          title="Estimated OOP Savings" 
          value="$2,450"
          icon={DollarSign}
          description="Through AI recommendations"
        />
        <MetricCard 
          title="Avg. Response Time" 
          value="2.1 days"
          icon={Clock}
          description="For your insurance"
        />
        <MetricCard 
          title="Upcoming Appointments" 
          value={2}
          icon={Calendar}
          description="Next: Oct 15"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Active Authorizations</CardTitle>
              <CardDescription>
                Track your prior authorization requests
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {mockAuthorizations.map((auth) => (
                <div 
                  key={auth.id} 
                  className="border border-card-border rounded-md p-4 hover-elevate"
                  data-testid={`card-authorization-${auth.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="font-medium">{auth.procedure}</div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {auth.provider} • {auth.submittedDate}
                      </div>
                    </div>
                    <StatusBadge status={auth.status} />
                  </div>
                  <div className="text-xs text-muted-foreground font-mono">
                    {auth.id}
                  </div>
                </div>
              ))}
              <Button variant="outline" className="w-full" data-testid="button-view-all-auth">
                View All Authorizations
              </Button>
            </CardContent>
          </Card>

          <CostBreakdown 
            procedureCost={12500}
            insuranceCoverage={10000}
            outOfPocket={2500}
            deductible={1500}
            copay={1000}
          />
        </div>

        <div className="space-y-6">
          <AIPredictionCard 
            approvalLikelihood={87}
            reasoning="Similar procedures for your diagnosis have a 92% approval rate with your insurance carrier. Your provider has included comprehensive clinical documentation supporting medical necessity."
            alternatives={[
              {
                procedure: "Physical Therapy (12 weeks)",
                cost: 1200,
                savings: 8800
              },
              {
                procedure: "Corticosteroid Injection",
                cost: 850,
                savings: 9150
              }
            ]}
          />

          <Card>
            <CardHeader>
              <CardTitle>Your Care Journey</CardTitle>
              <CardDescription>
                Timeline of your treatment progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CareTimeline events={mockTimelineEvents} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
