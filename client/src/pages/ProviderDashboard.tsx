import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Clock, CheckCircle2, FileText, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";

//todo: remove mock functionality
const mockPatients = [
  {
    id: "P001",
    name: "John Doe",
    mrn: "MRN-2025-001",
    procedure: "Arthroscopic Knee Surgery",
    status: "pending" as const,
    priority: "high",
    submittedDate: "Oct 10, 2025",
    daysWaiting: 0,
  },
  {
    id: "P002",
    name: "Sarah Williams",
    mrn: "MRN-2025-002",
    procedure: "Cardiac Catheterization",
    status: "in_progress" as const,
    priority: "urgent",
    submittedDate: "Oct 9, 2025",
    daysWaiting: 1,
  },
  {
    id: "P003",
    name: "Michael Chen",
    mrn: "MRN-2025-003",
    procedure: "Hip Replacement Surgery",
    status: "approved" as const,
    priority: "medium",
    submittedDate: "Oct 5, 2025",
    daysWaiting: 5,
  },
];

export default function ProviderDashboard() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPatients = mockPatients.filter(patient => 
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.mrn.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
          title="Active Patients" 
          value={24}
          icon={Users}
          description="Under your care"
        />
        <MetricCard 
          title="Pending Reviews" 
          value={8}
          icon={Clock}
          description="Awaiting decision"
        />
        <MetricCard 
          title="Approved This Week" 
          value={12}
          icon={CheckCircle2}
          description="+3 from last week"
          trend={{ value: "+25%", positive: true }}
        />
        <MetricCard 
          title="Avg. Approval Time" 
          value="2.3 days"
          icon={FileText}
          description="Your submissions"
          trend={{ value: "-0.5 days", positive: true }}
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search patients by name or MRN..." 
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-patients"
          />
        </div>
        <Button data-testid="button-submit-authorization">
          <FileText className="h-4 w-4 mr-2" />
          Submit Authorization
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Patient Authorization Queue</CardTitle>
          <CardDescription>
            Manage and track authorization requests for your patients
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredPatients.map((patient) => (
              <div 
                key={patient.id}
                className="border border-card-border rounded-md p-4 hover-elevate"
                data-testid={`card-patient-${patient.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="font-semibold">{patient.name}</div>
                      <span className="text-xs font-mono text-muted-foreground">{patient.mrn}</span>
                      {patient.priority === "urgent" && (
                        <span className="text-xs px-2 py-0.5 bg-red-500/10 text-red-600 dark:text-red-400 rounded-md border border-red-500/20">
                          URGENT
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {patient.procedure}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>Submitted: {patient.submittedDate}</span>
                      <span>•</span>
                      <span>Waiting: {patient.daysWaiting} {patient.daysWaiting === 1 ? 'day' : 'days'}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={patient.status} />
                    <Button variant="outline" size="sm" data-testid={`button-view-${patient.id}`}>
                      View Details
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
