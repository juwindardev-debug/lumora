"use client";

import * as React from "react";

/**
 * Error boundary for the lazy 3D hero. If the WebGL scene throws (e.g. context
 * loss, unsupported GPU), we render the provided static fallback instead of
 * crashing the landing page.
 */
export class HeroErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    /* swallow — fallback is shown */
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}
