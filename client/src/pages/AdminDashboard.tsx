import { MetricCard } from "@/components/MetricCard";
import { StatusBadge } from "@/components/StatusBadge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ClipboardList, TrendingUp, Users, DollarSign, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";

//todo: remove mock functionality
const mockAuthQueue = [
  {
    id: "AUTH-2025-001",
    patientName: "John Doe",
    provider: "Dr. Sarah Johnson",
    procedure: "Arthroscopic Knee Surgery",
    status: "pending" as const,
    cost: 12500,
    aiScore: 87,
    submittedDate: "Oct 10, 2025",
    cmsDeadline: "Oct 12, 2025",
  },
  {
    id: "AUTH-2025-005",
    patientName: "Sarah Williams",
    provider: "Dr. Michael Chen",
    procedure: "Cardiac Catheterization",
    status: "in_progress" as const,
    cost: 28000,
    aiScore: 92,
    submittedDate: "Oct 9, 2025",
    cmsDeadline: "Oct 11, 2025",
  },
  {
    id: "AUTH-2025-003",
    patientName: "Robert Martinez",
    provider: "Dr. Emily Brown",
    procedure: "Spinal Fusion Surgery",
    status: "pending" as const,
    cost: 45000,
    aiScore: 68,
    submittedDate: "Oct 8, 2025",
    cmsDeadline: "Oct 10, 2025",
  },
];

export default function AdminDashboard() {
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredQueue = statusFilter === "all" 
    ? mockAuthQueue 
    : mockAuthQueue.filter(item => item.status === statusFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Care coordination and authorization management overview
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard 
          title="Total Authorizations" 
          value={156}
          icon={ClipboardList}
          description="This month"
          trend={{ value: "+12%", positive: true }}
        />
        <MetricCard 
          title="Approval Rate" 
          value="94.2%"
          icon={TrendingUp}
          description="Above target"
          trend={{ value: "+2.1%", positive: true }}
        />
        <MetricCard 
          title="Active Patients" 
          value={342}
          icon={Users}
          description="In care journey"
        />
        <MetricCard 
          title="Cost Savings (YTD)" 
          value="$1.2M"
          icon={DollarSign}
          description="Through AI optimization"
          trend={{ value: "+$180K this quarter", positive: true }}
        />
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 flex-1">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[200px]" data-testid="select-status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="denied">Denied</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button variant="outline" data-testid="button-export-report">
          Export Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Authorization Queue</CardTitle>
          <CardDescription>
            Manage pending authorization requests with AI-powered insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredQueue.map((auth) => (
              <div 
                key={auth.id}
                className="border border-card-border rounded-md p-4 hover-elevate"
                data-testid={`card-auth-${auth.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-3">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="font-semibold">{auth.patientName}</span>
                        <span className="text-xs font-mono text-muted-foreground">{auth.id}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {auth.procedure} • {auth.provider}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground">Submitted</div>
                        <div className="font-medium">{auth.submittedDate}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">CMS Deadline</div>
                        <div className="font-medium text-amber-600 dark:text-amber-400">{auth.cmsDeadline}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">Est. Cost</div>
                        <div className="font-medium">${auth.cost.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">AI Score</div>
                        <div className={`font-semibold ${
                          auth.aiScore >= 75 ? "text-green-600 dark:text-green-400" : 
                          auth.aiScore >= 50 ? "text-amber-600 dark:text-amber-400" : 
                          "text-red-600 dark:text-red-400"
                        }`}>
                          {auth.aiScore}%
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={auth.status} />
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" data-testid={`button-review-${auth.id}`}>
                        Review
                      </Button>
                      <Button size="sm" data-testid={`button-approve-${auth.id}`}>
                        Approve
                      </Button>
                    </div>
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
