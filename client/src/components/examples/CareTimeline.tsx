import { CareTimeline } from "../CareTimeline";

export default function CareTimelineExample() {
  const events = [
    {
      id: "1",
      date: "Oct 5, 2025",
      title: "Initial Consultation",
      description: "Met with Dr. Smith for knee pain assessment",
      status: "completed" as const,
    },
    {
      id: "2",
      date: "Oct 8, 2025",
      title: "MRI Scan",
      description: "Diagnostic imaging completed at Regional Medical Center",
      status: "completed" as const,
    },
    {
      id: "3",
      date: "Oct 10, 2025",
      title: "Prior Authorization Submitted",
      description: "Request for arthroscopic surgery pending approval",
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

  return (
    <div className="p-4 max-w-2xl">
      <CareTimeline events={events} />
    </div>
  );
}
