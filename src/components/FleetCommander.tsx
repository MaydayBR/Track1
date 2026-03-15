import { useMemo } from "react";
import type { NormalizedMissionState, DecisionEpisode } from "../../types";

// Captain avatar: bust of a man in naval captain's cap and uniform (SVG, no external assets)
function CaptainAvatar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* shoulders / uniform */}
      <path d="M10 54c0 4 6 8 22 8s22-4 22-8l-4-10H14L10 54z" fill="#1e3a5f" />
      <path d="M18 46h28v8H18v-8z" fill="#1e3a5f" />
      {/* collar */}
      <path d="M28 46v-3l4 3 4-3v3" fill="#2d4a6f" />
      {/* neck — curved for realism */}
      <path
        d="M26 38c0-2 2.5-4 6-4s6 2 6 4v6H26v-6z"
        fill="#d4a574"
      />
      {/* face — oval, human proportions */}
      <ellipse cx="32" cy="32" rx="12" ry="14" fill="#d4a574" />
      {/* ears */}
      <ellipse cx="20" cy="32" rx="2.5" ry="3.5" fill="#d4a574" />
      <ellipse cx="44" cy="32" rx="2.5" ry="3.5" fill="#d4a574" />
      {/* captain's cap — white top with soft curve */}
      <path
        d="M14 18c0-4 8-8 18-8s18 4 18 8v2c0 3-6 6-18 6s-18-3-18-6v-2z"
        fill="#f5f5f5"
      />
      {/* cap brim — curved */}
      <path
        d="M12 20c0 2 4 6 20 6s20-4 20-6c0-2-4-4-20-4S12 18 12 20z"
        fill="#1a1a1a"
      />
      {/* eyebrows — subtle, natural curve */}
      <path
        d="M24 25.5c1.5-.5 3 0 4 .5"
        stroke="#8b6914"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M40 25.5c-1.5-.5-3 0-4 .5"
        stroke="#8b6914"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* eyes — almond shape with iris and highlight */}
      <ellipse cx="27" cy="28" rx="2.2" ry="1.8" fill="#5c4a32" />
      <circle cx="27.5" cy="27.5" r="0.5" fill="#fafafa" opacity="0.9" />
      <ellipse cx="37" cy="28" rx="2.2" ry="1.8" fill="#5c4a32" />
      <circle cx="37.5" cy="27.5" r="0.5" fill="#fafafa" opacity="0.9" />
      {/* nose — very subtle */}
      <path
        d="M32 30c0 0 1 4 0 5"
        stroke="#c4956a"
        strokeWidth="0.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* mouth — gentle neutral curve */}
      <path
        d="M28 35c2 1 4 1 6 0"
        stroke="#a67c52"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

interface FleetCommanderProps {
  state: NormalizedMissionState;
  selectedEventId: string | null;
  selectedContactId: string | null;
}

// ─── Confidence badge styling ─────────────────────────────────────────────────

interface BadgeStyle {
  bg: string;
  text: string;
  display: string;
}

function confidenceBadge(confidence: number, label: string): BadgeStyle {
  if (confidence >= 75) {
    return {
      bg: "bg-green-900",
      text: "text-green-300",
      display: label || "HIGH",
    };
  }
  if (confidence >= 40) {
    return {
      bg: "bg-amber-900",
      text: "text-amber-300",
      display: label || "MEDIUM",
    };
  }
  return {
    bg: "bg-red-900",
    text: "text-red-300",
    display: label || "LOW",
  };
}

function formatTs(date: Date | undefined | null): string {
  if (!date || !(date instanceof Date) || isNaN(date.getTime())) return "—";
  return date.toISOString().substring(11, 19) + " UTC";
}

// ─── Episode resolution logic ─────────────────────────────────────────────────

function resolveEpisode(
  state: NormalizedMissionState,
  selectedEventId: string | null,
  selectedContactId: string | null
): DecisionEpisode | null {
  const byEvent = state.decisionEpisodesByEvent;

  // Priority 1: direct event match
  if (selectedEventId && byEvent[selectedEventId]) {
    const ep = byEvent[selectedEventId];
    console.log("[FleetCommand:Fleet] rendering episode (event match)", {
      id: ep.id,
      confidence: ep.confidence,
      triggerEventId: selectedEventId,
    });
    return ep;
  }

  // Priority 2: contact → related alert → episode
  if (selectedContactId) {
    const relatedAlert = state.alerts.find(
      (a) => a.relatedContactId === selectedContactId
    );
    if (relatedAlert && byEvent[relatedAlert.id]) {
      const ep = byEvent[relatedAlert.id];
      console.log(
        "[FleetCommand:Fleet] rendering episode (contact→event match)",
        { id: ep.id, contactId: selectedContactId, viaAlertId: relatedAlert.id }
      );
      return ep;
    }
  }

  // Priority 3: default episode
  if (byEvent["default"]) {
    const ep = byEvent["default"];
    console.log("[FleetCommand:Fleet] rendering episode (default)", {
      id: ep.id,
      confidence: ep.confidence,
    });
    return ep;
  }

  // Priority 4: first available episode
  if (state.decisionEpisodes.length > 0) {
    const ep = state.decisionEpisodes[0];
    console.log("[FleetCommand:Fleet] rendering first available episode", {
      id: ep.id,
    });
    return ep;
  }

  console.log("[FleetCommand:Fleet] no episode available");
  return null;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function FleetCommander({
  state,
  selectedEventId,
  selectedContactId,
}: FleetCommanderProps) {
  const episode = useMemo<DecisionEpisode | null>(
    () => resolveEpisode(state, selectedEventId, selectedContactId),
    [selectedEventId, selectedContactId, state]
  );

  const badge = episode
    ? confidenceBadge(episode.confidence, episode.confidenceLabel)
    : null;

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header */}
      <div className="shrink-0 px-3 py-2 border-b border-gray-700 flex items-center gap-2">
        <div className="w-10 h-10 rounded-full bg-gray-800 border-2 border-gray-600 flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-gray-700">
          <CaptainAvatar className="w-11 h-11 scale-110" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Fleet Commander
          </h2>
          {episode && (
            <p className="text-xs text-gray-500 font-mono truncate">
              ep:{episode.id} · {formatTs(episode.generatedAt)}
            </p>
          )}
        </div>
        {badge && (
          <span
            className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded uppercase ${badge.bg} ${badge.text}`}
          >
            {badge.display}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto min-h-0 px-3 py-3 space-y-4">
        {!episode ? (
          <p className="text-gray-400 text-sm">
            Select an event or contact to see an explanation.
          </p>
        ) : (
          <>
            <Section label="Situation" content={episode.situation} />
            <Section label="Reason" content={episode.reason} />

            {episode.evidence.length > 0 && (
              <div>
                <SectionLabel label="Evidence" />
                <ul className="mt-1 space-y-1">
                  {episode.evidence.map((ev, i) => (
                    <li
                      key={i}
                      className="flex gap-2 text-xs text-gray-300"
                    >
                      <span className="text-cyan-500 shrink-0">•</span>
                      <span>
                        <span className="text-gray-400">
                          {ev.label}:
                        </span>{" "}
                        {ev.value}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Section
              label="Recommendation"
              content={episode.recommendation}
            />

            {episode.expectedNextStep && (
              <Section
                label="Expected Next"
                content={episode.expectedNextStep}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionLabel({ label }: { label: string }) {
  return (
    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
      {label}
    </p>
  );
}

function Section({ label, content }: { label: string; content: string }) {
  return (
    <div>
      <SectionLabel label={label} />
      <p className="mt-1 text-sm text-gray-100 leading-relaxed">{content}</p>
    </div>
  );
}
