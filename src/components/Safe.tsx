import { Component, type ReactNode } from 'react';

/** If something inside breaks, shows `fallback` instead of a blank screen. */
export class Safe extends Component<{ children: ReactNode; fallback: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    return this.state.broken ? this.props.fallback : this.props.children;
  }
}
