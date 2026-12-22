import { Component, type ReactNode } from 'react';

/**
 * React removes the whole page when a part of it throws, and a lazy file that cannot be fetched throws.
 * That happens to anyone who is watching the film while a new version of the site is published.
 */
export class Rescue extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
