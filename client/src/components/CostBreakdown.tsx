import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Shield, Wallet } from "lucide-react";

interface CostBreakdownProps {
  procedureCost: number;
  insuranceCoverage: number;
  outOfPocket: number;
  deductible?: number;
  copay?: number;
}

export function CostBreakdown({ 
  procedureCost, 
  insuranceCoverage, 
  outOfPocket,
  deductible,
  copay 
}: CostBreakdownProps) {
  const coveragePercentage = (insuranceCoverage / procedureCost) * 100;

  return (
    <Card data-testid="card-cost-breakdown">
      <CardHeader>
        <div className="flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" />
          <CardTitle>Cost Transparency</CardTitle>
        </div>
        <CardDescription>
          Clear breakdown of your expected costs
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">Total Procedure Cost</span>
            </div>
            <span className="font-semibold">${procedureCost.toLocaleString()}</span>
          </div>

          <div className="flex items-center justify-between p-3 bg-primary/5 rounded-md">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="font-medium">Insurance Coverage ({coveragePercentage.toFixed(0)}%)</span>
            </div>
            <span className="font-semibold text-primary">
              -${insuranceCoverage.toLocaleString()}
            </span>
          </div>

          {deductible && (
            <div className="flex items-center justify-between text-sm text-muted-foreground px-3">
              <span>Deductible Applied</span>
              <span>${deductible.toLocaleString()}</span>
            </div>
          )}

          {copay && (
            <div className="flex items-center justify-between text-sm text-muted-foreground px-3">
              <span>Copay</span>
              <span>${copay.toLocaleString()}</span>
            </div>
          )}

          <div className="border-t pt-3">
            <div className="flex items-center justify-between p-3 bg-accent rounded-md">
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4" />
                <span className="font-semibold">Your Out-of-Pocket Cost</span>
              </div>
              <span className="text-2xl font-bold" data-testid="text-oop-cost">
                ${outOfPocket.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
