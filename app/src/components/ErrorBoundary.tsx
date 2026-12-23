import React from "react";
import { trackEvent } from "../lib/track";

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    trackEvent(
      "error",
      window.location.pathname,
      `${error.message}\n${error.stack || ""}\n${info.componentStack || ""}`,
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container center-card">
          <div className="card">
            <h1>Oups, une erreur est survenue</h1>
            <p className="muted">
              L'incident a été signalé automatiquement. Tu peux recharger la page.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Recharger
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
