import { Component } from "react";

/** Renders `fallback` if the WebGL scene throws. Adapted from Componentry's Spiral 3D Slider. */
export default class WebGLErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
