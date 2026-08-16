import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Brain, TrendingUp, DollarSign, AlertTriangle, FileSearch } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface Alternative {
  procedure: string;
  cost: number;
  savings: number;
}

interface AIPredictionCardProps {
  approvalLikelihood: number;
  reasoning: string;
  riskFactors?: string[];
  missingDocFlags?: string[];
  alternatives?: Alternative[];
}

export function AIPredictionCard({
  approvalLikelihood,
  reasoning,
  riskFactors = [],
  missingDocFlags = [],
  alternatives = [],
}: AIPredictionCardProps) {
  const getConfidenceColor = (score: number) => {
    if (score >= 75) return "text-green-600 dark:text-green-400";
    if (score >= 50) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  };

  const getProgressColor = (score: number) => {
    if (score >= 75) return "bg-green-500";
    if (score >= 50) return "bg-amber-500";
    return "bg-red-500";
  };

  return (
    <Card data-testid="card-ai-prediction">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" />
          <CardTitle>AI Authorization Analysis</CardTitle>
        </div>
        <CardDescription>
          GPT-4 prediction based on procedure codes, diagnosis, and historical approval patterns
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Approval likelihood */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Approval Likelihood</span>
            <span
              className={`text-2xl font-semibold ${getConfidenceColor(approvalLikelihood)}`}
              data-testid="text-approval-score"
            >
              {approvalLikelihood}%
            </span>
          </div>
          <Progress
            value={approvalLikelihood}
            className="h-2"
            indicatorClassName={getProgressColor(approvalLikelihood)}
          />
        </div>

        {/* AI reasoning */}
        <div className="bg-muted/50 p-4 rounded-md">
          <div className="flex items-start gap-2">
            <TrendingUp className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-medium mb-1">AI Reasoning</div>
              <div className="text-sm text-muted-foreground">{reasoning}</div>
            </div>
          </div>
        </div>

        {/* Risk factors */}
        {riskFactors.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-medium">Denial Risk Factors</span>
            </div>
            <ul className="space-y-1.5">
              {riskFactors.map((factor, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0" />
                  {factor}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Missing documentation flags */}
        {missingDocFlags.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <FileSearch className="h-4 w-4 text-red-500" />
              <span className="text-sm font-medium">Missing Documentation</span>
            </div>
            <ul className="space-y-1.5">
              {missingDocFlags.map((flag, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <Badge variant="destructive" className="text-xs mt-0.5 shrink-0 px-1.5 py-0">
                    Missing
                  </Badge>
                  {flag}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Cost-effective alternatives */}
        {alternatives.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <DollarSign className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Cost-Effective Alternatives</span>
            </div>
            <div className="space-y-2">
              {alternatives.map((alt, index) => (
                <div
                  key={index}
                  className="bg-card border border-card-border rounded-md p-3 hover-elevate"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{alt.procedure}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        Estimated cost: ${alt.cost.toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-green-600 dark:text-green-400">
                        Save ${alt.savings.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
