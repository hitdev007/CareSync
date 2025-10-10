import { StatusBadge } from "../StatusBadge";

export default function StatusBadgeExample() {
  return (
    <div className="p-4 space-y-2">
      <StatusBadge status="approved" />
      <StatusBadge status="pending" />
      <StatusBadge status="denied" />
      <StatusBadge status="in_progress" />
    </div>
  );
}
