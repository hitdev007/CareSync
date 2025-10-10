import { CostBreakdown } from "../CostBreakdown";

export default function CostBreakdownExample() {
  return (
    <div className="p-4 max-w-2xl">
      <CostBreakdown 
        procedureCost={12500}
        insuranceCoverage={10000}
        outOfPocket={2500}
        deductible={1500}
        copay={1000}
      />
    </div>
  );
}
