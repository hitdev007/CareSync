import { AIPredictionCard } from "../AIPredictionCard";

export default function AIPredictionCardExample() {
  return (
    <div className="p-4 max-w-2xl">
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
    </div>
  );
}
