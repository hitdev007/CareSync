import { CheckCircle2, Circle, Clock } from "lucide-react";

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  status: "completed" | "current" | "upcoming";
}

interface CareTimelineProps {
  events: TimelineEvent[];
}

export function CareTimeline({ events }: CareTimelineProps) {
  return (
    <div className="space-y-6" data-testid="component-care-timeline">
      {events.map((event, index) => (
        <div key={event.id} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className={`rounded-full p-1 ${
              event.status === "completed" 
                ? "bg-green-500/10 text-green-600 dark:text-green-400" 
                : event.status === "current"
                ? "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400"
                : "bg-muted text-muted-foreground"
            }`}>
              {event.status === "completed" ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : event.status === "current" ? (
                <Clock className="h-5 w-5" />
              ) : (
                <Circle className="h-5 w-5" />
              )}
            </div>
            {index < events.length - 1 && (
              <div className={`w-0.5 h-full min-h-[60px] ${
                event.status === "completed" 
                  ? "bg-green-500/20" 
                  : "bg-border"
              }`} />
            )}
          </div>
          <div className="flex-1 pb-8">
            <div className="text-sm text-muted-foreground">{event.date}</div>
            <div className="font-medium mt-1">{event.title}</div>
            <div className="text-sm text-muted-foreground mt-1">{event.description}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
