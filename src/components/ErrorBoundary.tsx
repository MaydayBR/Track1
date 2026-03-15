import { Component, type ReactNode, type ErrorInfo } from "react";
import { AlertTriangle } from "lucide-react";

interface ErrorBoundaryProps {
  panelName: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

/**
 * Catches render-phase errors in a child tree and displays a fallback panel
 * instead of crashing the entire app. Each major panel (MissionMap, EventTimeline,
 * FleetCommander) should be wrapped in its own ErrorBoundary.
 */
export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(
      `[FleetCommand:${this.props.panelName}] render error`,
      { message: error.message, componentStack: info.componentStack }
    );
  }

  handleRetry = () => {
    console.log(`[FleetCommand:${this.props.panelName}] retrying after error`);
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full bg-gray-900 p-6 gap-3">
          <AlertTriangle className="w-8 h-8 text-amber-400" />
          <p className="text-sm font-semibold text-gray-200">
            {this.props.panelName} — Render Error
          </p>
          <p className="text-xs text-gray-400 text-center max-w-xs">
            {this.state.error?.message ?? "An unexpected error occurred."}
          </p>
          <button
            onClick={this.handleRetry}
            className="mt-2 text-xs text-cyan-400 hover:text-cyan-300 font-mono px-3 py-1 rounded border border-gray-600 hover:border-cyan-600 transition-colors"
          >
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
