import { useMemo, useRef, useEffect } from "react";
import type { AlertEvent, AlertSeverity } from "../../types";

interface EventTimelineProps {
  alerts: AlertEvent[];
  selectedEventId: string | null;
  onEventSelect: (eventId: string) => void;
}

const SEVERITY_BAR: Record<AlertSeverity, string> = {
  critical: "bg-red-500",
  warning: "bg-amber-400",
  info: "bg-blue-500",
  nominal: "bg-gray-500",
};

const SEVERITY_TEXT: Record<AlertSeverity, string> = {
  critical: "text-red-400",
  warning: "text-amber-400",
  info: "text-blue-400",
  nominal: "text-gray-400",
};

const SEVERITY_BG: Record<AlertSeverity, string> = {
  critical: "bg-red-900/30",
  warning: "bg-amber-900/30",
  info: "bg-blue-900/20",
  nominal: "bg-gray-900/20",
};

function formatTimestamp(date: Date): string {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return "—";
  return date.toISOString().substring(11, 19) + " UTC";
}

export default function EventTimeline({
  alerts,
  selectedEventId,
  onEventSelect,
}: EventTimelineProps) {
  const sorted = useMemo(
    () =>
      [...alerts].sort(
        (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
      ),
    [alerts]
  );

  // Log only when the alert count or selection actually changes
  const prevLogRef = useRef<string>("");
  useEffect(() => {
    const logKey = `${sorted.length}:${selectedEventId}`;
    if (logKey !== prevLogRef.current) {
      console.log("[FleetCommand:Timeline] rendering", {
        alertCount: sorted.length,
        selectedEventId,
      });
      prevLogRef.current = logKey;
    }
  }, [sorted.length, selectedEventId]);

  // Auto-scroll selected event into view
  const selectedRowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (selectedEventId && selectedRowRef.current) {
      selectedRowRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [selectedEventId]);

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <div className="shrink-0 px-3 py-2 border-b border-gray-700">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          Event Timeline
          <span className="ml-2 text-gray-600 font-normal">
            ({sorted.length})
          </span>
        </h2>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {sorted.length === 0 ? (
          <p className="text-gray-500 text-sm px-3 py-4">
            No events recorded.
          </p>
        ) : (
          <ul className="divide-y divide-gray-800">
            {sorted.map((alert) => {
              const isSelected = alert.id === selectedEventId;
              return (
                <li
                  key={alert.id}
                  ref={isSelected ? selectedRowRef : undefined}
                  onClick={() => {
                    console.log(
                      "[FleetCommand:Timeline] event selected",
                      {
                        id: alert.id,
                        severity: alert.severity,
                        title: alert.title,
                      }
                    );
                    onEventSelect(alert.id);
                  }}
                  className={`
                    flex cursor-pointer transition-colors
                    ${SEVERITY_BG[alert.severity] ?? "bg-gray-900/20"}
                    ${
                      isSelected
                        ? "bg-gray-800 ring-1 ring-cyan-500 ring-inset"
                        : "hover:bg-gray-800/50"
                    }
                  `}
                >
                  {/* Left severity bar */}
                  <div
                    className={`w-1 shrink-0 ${SEVERITY_BAR[alert.severity] ?? "bg-gray-500"}`}
                  />

                  {/* Content */}
                  <div className="flex-1 px-2 py-2 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs font-medium truncate ${SEVERITY_TEXT[alert.severity] ?? "text-gray-400"}`}
                      >
                        {alert.title}
                      </span>
                      <span className="text-xs text-gray-500 font-mono shrink-0">
                        {formatTimestamp(alert.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                      {alert.detail.length > 80
                        ? alert.detail.slice(0, 80) + "…"
                        : alert.detail}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-xs uppercase font-mono ${SEVERITY_TEXT[alert.severity] ?? "text-gray-400"}`}
                      >
                        {alert.severity}
                      </span>
                      <span className="text-xs text-gray-600">·</span>
                      <span className="text-xs text-gray-500">
                        {alert.category}
                      </span>
                      {alert.isAcknowledged && (
                        <>
                          <span className="text-xs text-gray-600">·</span>
                          <span className="text-xs text-green-600">ACK</span>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
