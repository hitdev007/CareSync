import { MetricCard } from "../MetricCard";
import { FileText, DollarSign, Clock } from "lucide-react";

export default function MetricCardExample() {
  return (
    <div className="p-4 grid gap-4 md:grid-cols-3">
      <MetricCard 
        title="Pending Authorizations" 
        value={3}
        icon={FileText}
        description="Awaiting review"
      />
      <MetricCard 
        title="Estimated Savings" 
        value="$2,450"
        icon={DollarSign}
        trend={{ value: "+$320 this month", positive: true }}
      />
      <MetricCard 
        title="Avg. Processing Time" 
        value="2.3 days"
        icon={Clock}
        trend={{ value: "-0.5 days faster", positive: true }}
      />
    </div>
  );
}
