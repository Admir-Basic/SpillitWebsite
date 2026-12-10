'use client';

import qrcode from 'qrcode-generator';
import { useMemo } from 'react';

/** Quiet zone around the code, in modules (the spec asks for 4; the light tile around the SVG adds the rest). */
const MARGIN = 2;

/**
 * QR code drawn in the browser as one SVG path (no third-party service ever sees the join link).
 * Always dark modules on a light tile, whatever the theme — scanners need that contrast.
 */
export function TvQr({ value, label, className = '' }: { value: string; label: string; className?: string }) {
  const code = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      const count = qr.getModuleCount();
      let path = '';
      for (let row = 0; row < count; row += 1) {
        for (let col = 0; col < count; col += 1) {
          if (qr.isDark(row, col)) path += `M${col + MARGIN} ${row + MARGIN}h1v1h-1z`;
        }
      }
      return { size: count + MARGIN * 2, path };
    } catch {
      // Value too long for a QR code: the link text under it still works.
      return null;
    }
  }, [value]);

  if (!code) return null;
  return (
    <div className={`rounded-input bg-on-dark p-2 text-on-light 2xl:p-4 ${className}`}>
      <svg role="img" aria-label={label} viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" className="block h-auto w-full">
        <path d={code.path} fill="currentColor" />
      </svg>
    </div>
  );
}
