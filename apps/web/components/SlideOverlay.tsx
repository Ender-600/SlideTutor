/**
 * SlideOverlay - Renders visual overlays on top of slides
 * Supports: highlight, dim_except, zoom_to
 */

import { OverlayState } from '@/lib/stepRunner';
import styles from './SlideOverlay.module.css';

interface SlideOverlayProps {
  overlay: OverlayState;
  containerWidth: number;
  containerHeight: number;
}

export default function SlideOverlay({
  overlay,
  containerWidth,
  containerHeight,
}: SlideOverlayProps) {
  if (!overlay.type || !overlay.bbox) return null;

  const [x1, y1, x2, y2] = overlay.bbox;
  const x = x1 * containerWidth;
  const y = y1 * containerHeight;
  const width = (x2 - x1) * containerWidth;
  const height = (y2 - y1) * containerHeight;

  if (overlay.type === 'highlight') {
    return (
      <svg className={styles.overlay} width={containerWidth} height={containerHeight}>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill="none"
          stroke="#FFD700"
          strokeWidth="4"
          className={styles.highlight}
        />
      </svg>
    );
  }

  if (overlay.type === 'dim_except') {
    return (
      <svg className={styles.overlay} width={containerWidth} height={containerHeight}>
        <defs>
          <mask id="dim-mask">
            <rect width="100%" height="100%" fill="white" />
            <rect x={x} y={y} width={width} height={height} fill="black" />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="black"
          opacity="0.6"
          mask="url(#dim-mask)"
        />
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill="none"
          stroke="#FFD700"
          strokeWidth="2"
        />
      </svg>
    );
  }

  if (overlay.type === 'zoom_to') {
    // Simple zoom effect using CSS transform
    const centerX = (x1 + x2) / 2;
    const centerY = (y1 + y2) / 2;
    const scale = 1.5;

    return (
      <div
        className={styles.zoomIndicator}
        style={{
          left: `${centerX * 100}%`,
          top: `${centerY * 100}%`,
          transform: `translate(-50%, -50%) scale(${scale})`,
        }}
      >
        <div className={styles.zoomBox} style={{ width, height }} />
      </div>
    );
  }

  return null;
}

