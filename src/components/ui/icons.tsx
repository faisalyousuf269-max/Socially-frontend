import type { ReactNode, SVGProps } from 'react';

/**
 * SOCIALY glyph system.
 *
 * One 24px optical grid, 1.7 stroke, round caps and joins. Icons that express
 * a navigational state also have a filled variant so active navigation is
 * expressed by weight as well as colour — never by mixing icon families.
 */
export interface GlyphProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  filled?: boolean;
}

interface BaseGlyphProps extends GlyphProps {
  children: ReactNode;
  viewBox?: string;
}

function Glyph({ size = 21, filled = false, className, children, viewBox = '0 0 24 24', ...rest }: BaseGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={filled ? 1.4 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

const solid = {
  fill: 'currentColor',
  stroke: 'none',
} as const;

/* ---------------------------------- Nav ---------------------------------- */

export function HomeGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.66 2.94a2.2 2.2 0 0 1 2.68 0l7.35 5.58c.51.39.81 1 .81 1.64v9.06a2.4 2.4 0 0 1-2.4 2.4h-3.7a1.1 1.1 0 0 1-1.1-1.1v-4.12a2.3 2.3 0 0 0-4.6 0v4.12a1.1 1.1 0 0 1-1.1 1.1H4.9a2.4 2.4 0 0 1-2.4-2.4v-9.06c0-.64.3-1.25.81-1.64l7.35-5.58Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M4.2 10.4 11.06 5.2a1.5 1.5 0 0 1 1.88 0l6.86 5.2" />
      <path d="M5.7 9.6v10.1a1.1 1.1 0 0 0 1.1 1.1h3.36a1.1 1.1 0 0 0 1.1-1.1v-4.02a.74.74 0 0 1 .74-.74h0a.74.74 0 0 1 .74.74v4.02a1.1 1.1 0 0 0 1.1 1.1h3.36a1.1 1.1 0 0 0 1.1-1.1V9.6" />
    </Glyph>
  );
}

export function CompassGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2.1a9.9 9.9 0 1 0 0 19.8 9.9 9.9 0 0 0 0-19.8Zm4.62 5.28-2.53 5.9a1.9 1.9 0 0 1-1.01 1.01l-5.9 2.53a.62.62 0 0 1-.81-.81l2.53-5.9a1.9 1.9 0 0 1 1.01-1.01l5.9-2.53a.62.62 0 0 1 .81.81Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m16.1 7.9-2.2 5.16a1.4 1.4 0 0 1-.74.74L7.9 16.1l2.2-5.16a1.4 1.4 0 0 1 .74-.74L16.1 7.9Z" />
    </Glyph>
  );
}

export function ReelGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.1 2.4h9.8a4.7 4.7 0 0 1 4.7 4.7v9.8a4.7 4.7 0 0 1-4.7 4.7H7.1a4.7 4.7 0 0 1-4.7-4.7V7.1a4.7 4.7 0 0 1 4.7-4.7Zm6.63 9.06-4.06-2.4a.82.82 0 0 0-1.23.7v4.87a.82.82 0 0 0 1.23.7l4.06-2.4a.82.82 0 0 0 0-1.4Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <rect x="2.8" y="2.8" width="18.4" height="18.4" rx="4.3" />
      <path d="M10 8.4a.8.8 0 0 1 1.22-.68l4.2 2.6a.8.8 0 0 1 0 1.36l-4.2 2.6A.8.8 0 0 1 10 13.6V8.4Z" />
    </Glyph>
  );
}

export function BellGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M12 2.4a6.1 6.1 0 0 0-6.1 6.1v3.16l-1.5 2.53a1.6 1.6 0 0 0 1.36 2.42h12.48a1.6 1.6 0 0 0 1.36-2.42l-1.5-2.53V8.5A6.1 6.1 0 0 0 12 2.4Z"
      />
      <path
        {...solid}
        d="M9.55 18.5a2.6 2.6 0 0 0 4.9 0h-4.9Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M18.4 9.05a6.4 6.4 0 1 0-12.8 0v3.3L4.1 15.2a1.2 1.2 0 0 0 1.02 1.8h13.76a1.2 1.2 0 0 0 1.02-1.8l-1.5-2.85v-3.3Z" />
      <path d="M10 20.2a2.2 2.2 0 0 0 4 0" />
    </Glyph>
  );
}

export function MessageGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M12 2.6c-5.36 0-9.7 3.72-9.7 8.32 0 2.46 1.25 4.68 3.24 6.18v3.5c0 .62.7.98 1.2.61l3.3-2.44c.63.12 1.28.18 1.96.18 5.36 0 9.7-3.72 9.7-8.32S17.36 2.6 12 2.6Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M20.6 11.1c0 4.06-3.85 7.35-8.6 7.35-.79 0-1.56-.09-2.29-.26l-3.32 2.36-.03-3.7C4.24 15.4 3.4 13.35 3.4 11.1 3.4 7.04 7.25 4.1 12 4.1s8.6 2.94 8.6 7Z" />
      <path d="M8.6 10.7h.01M12 10.7h.01M15.4 10.7h.01" strokeWidth={2.1} />
    </Glyph>
  );
}

export function UserGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <circle {...solid} cx="12" cy="7.9" r="4.5" />
      <path
        {...solid}
        d="M12 14.1c-4.18 0-7.56 2.24-8.32 5.16-.2.8.45 1.54 1.27 1.54h14.1c.82 0 1.47-.74 1.27-1.54-.76-2.92-4.14-5.16-8.32-5.16Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <circle cx="12" cy="7.9" r="4.1" />
      <path d="M4.6 20.6c.7-3.06 3.78-5.3 7.4-5.3s6.7 2.24 7.4 5.3" />
    </Glyph>
  );
}

export function BookmarkGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M6.9 2.7h10.2a1.7 1.7 0 0 1 1.7 1.7v16.2a.9.9 0 0 1-1.39.75L12 18.1l-5.41 3.25a.9.9 0 0 1-1.39-.75V4.4a1.7 1.7 0 0 1 1.7-1.7Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M6.9 3.5h10.2a.9.9 0 0 1 .9.9v15.5a.4.4 0 0 1-.62.33L12 16.9l-5.38 3.33a.4.4 0 0 1-.62-.33V4.4a.9.9 0 0 1 .9-.9Z" />
    </Glyph>
  );
}

export function HeartGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M12 20.85c-.36 0-.72-.12-1-.36C7.42 17.4 2.75 13.35 2.75 8.7A5.1 5.1 0 0 1 7.85 3.6 5.2 5.2 0 0 1 12 5.72 5.2 5.2 0 0 1 16.15 3.6a5.1 5.1 0 0 1 5.1 5.1c0 4.65-4.67 8.7-8.25 11.79-.28.24-.64.36-1 .36Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M12 20.1c-3.5-2.97-8.05-6.9-8.05-11.4a4.75 4.75 0 0 1 4.75-4.75A4.7 4.7 0 0 1 12 5.95a4.7 4.7 0 0 1 3.3-2 4.75 4.75 0 0 1 4.75 4.75c0 4.5-4.55 8.43-8.05 11.4Z" />
    </Glyph>
  );
}

export function CommentGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M12 2.9c-5.2 0-9.4 3.55-9.4 7.93 0 2.3 1.15 4.4 3 5.85v3.2c0 .72.8 1.14 1.4.72l3.06-2.06c.62.13 1.27.2 1.94.2 5.2 0 9.4-3.55 9.4-7.93S17.2 2.9 12 2.9Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M20.2 10.83c0 3.9-3.67 7.05-8.2 7.05-.74 0-1.46-.08-2.15-.24l-3.1 2.13-.02-3.5C4.53 14.95 3.8 12.98 3.8 10.83 3.8 6.94 7.47 4.1 12 4.1s8.2 2.84 8.2 6.73Z" />
    </Glyph>
  );
}

export function ShareGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path {...solid} d="M14.4 3.6a1 1 0 0 1 1.7-.7l5.2 5.2a1 1 0 0 1 0 1.4l-5.2 5.2a1 1 0 0 1-1.7-.7V11.2h-1.9c-3.2 0-5.9 1.6-7.4 4.2a1 1 0 0 1-1.83-.75C4.6 9.9 8.6 6.6 13.7 6.6h.7V3.6Z" />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M14.4 3.9v4.6h-.7c-4.4 0-7.9 2.8-9 8.2 1.8-2.9 4.8-4.3 8.3-4.3h1.4v4.7l5.4-5.4-5.4-7Z" />
    </Glyph>
  );
}

export function SendGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        d="M3.1 3.6a.9.9 0 0 1 1.2-1.07l17 7.1a.9.9 0 0 1 0 1.66l-17 7.1a.9.9 0 0 1-1.2-1.07l2.5-6.24 8.1-1.08-8.1-1.08L3.1 3.6Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <path d="M20.4 11.4 3.2 4.2l2.3 5.8a2 2 0 0 0 1.3 1.18l6.9 1.82-6.9 1.82a2 2 0 0 0-1.3 1.18l-2.3 5.8L20.4 11.4Z" />
    </Glyph>
  );
}

export function PlusGlyph({ ...props }: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="M12 5.2v13.6M5.2 12h13.6" strokeWidth={1.9} />
    </Glyph>
  );
}

export function PlusSquareGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.6 2.6h8.8a5 5 0 0 1 5 5v8.8a5 5 0 0 1-5 5H7.6a5 5 0 0 1-5-5V7.6a5 5 0 0 1 5-5Zm3.15 5.15a1.25 1.25 0 0 1 2.5 0v3.1h3.1a1.25 1.25 0 0 1 0 2.5h-3.1v3.1a1.25 1.25 0 0 1-2.5 0v-3.1h-3.1a1.25 1.25 0 0 1 0-2.5h3.1v-3.1Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="4.2" />
      <path d="M12 8.2v7.6M8.2 12h7.6" />
    </Glyph>
  );
}

export function SearchGlyph({ ...props }: GlyphProps) {
  return (
    <Glyph {...props}>
      <circle cx="10.9" cy="10.9" r="7.1" />
      <path d="m16.4 16.4 4.2 4.2" strokeWidth={1.9} />
    </Glyph>
  );
}

export function SettingsGlyph({ filled, ...props }: GlyphProps) {
  return filled ? (
    <Glyph filled {...props}>
      <path
        {...solid}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.28 2.4h3.44a1.4 1.4 0 0 1 1.38 1.18l.22 1.44 1.38.8 1.38-.46a1.4 1.4 0 0 1 1.65.63l1.72 2.98a1.4 1.4 0 0 1-.33 1.77l-1.12.9v1.6l1.12.9a1.4 1.4 0 0 1 .33 1.77l-1.72 2.98a1.4 1.4 0 0 1-1.65.63l-1.38-.46-1.38.8-.22 1.44a1.4 1.4 0 0 1-1.38 1.18h-3.44a1.4 1.4 0 0 1-1.38-1.18l-.22-1.44-1.38-.8-1.38.46a1.4 1.4 0 0 1-1.65-.63l-1.72-2.98a1.4 1.4 0 0 1 .33-1.77l1.12-.9v-1.6l-1.12-.9a1.4 1.4 0 0 1-.33-1.77l1.72-2.98a1.4 1.4 0 0 1 1.65-.63l1.38.46 1.38-.8.22-1.44a1.4 1.4 0 0 1 1.38-1.18ZM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6Z"
      />
    </Glyph>
  ) : (
    <Glyph {...props}>
      <circle cx="12" cy="12" r="3.15" />
      <path d="M19.1 14.4a1.5 1.5 0 0 0 .3 1.65l.05.06a1.8 1.8 0 1 1-2.55 2.54l-.05-.05a1.5 1.5 0 0 0-1.65-.3 1.5 1.5 0 0 0-.91 1.37v.14a1.8 1.8 0 1 1-3.6 0v-.08a1.5 1.5 0 0 0-.98-1.37 1.5 1.5 0 0 0-1.65.3l-.05.05a1.8 1.8 0 1 1-2.55-2.54l.05-.06a1.5 1.5 0 0 0 .3-1.65 1.5 1.5 0 0 0-1.37-.9h-.14a1.8 1.8 0 1 1 0-3.6h.08a1.5 1.5 0 0 0 1.37-.98 1.5 1.5 0 0 0-.3-1.65l-.05-.05a1.8 1.8 0 1 1 2.54-2.55l.06.05a1.5 1.5 0 0 0 1.65.3h.07a1.5 1.5 0 0 0 .9-1.37v-.14a1.8 1.8 0 1 1 3.6 0v.08a1.5 1.5 0 0 0 .91 1.37 1.5 1.5 0 0 0 1.65-.3l.05-.05a1.8 1.8 0 1 1 2.55 2.54l-.05.06a1.5 1.5 0 0 0-.3 1.65v.07a1.5 1.5 0 0 0 1.37.9h.14a1.8 1.8 0 1 1 0 3.6h-.08a1.5 1.5 0 0 0-1.37.98Z" />
    </Glyph>
  );
}

/* ------------------------------- Actions -------------------------------- */

export function MicGlyph({ ...props }: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="9" y="2.6" width="6" height="11.2" rx="3" />
      <path d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0M12 17.6v3.8M9 21.4h6" />
    </Glyph>
  );
}

export function VideoGlyph({ ...props }: GlyphProps) {
  return (
    <Glyph {...props}>
      <rect x="2.6" y="6" width="12.8" height="12" rx="3.2" />
      <path d="m15.4 12 5.4-3.6a.6.6 0 0 1 .95.5v6.2a.6.6 0 0 1-.95.5L15.4 12Z" />
    </Glyph>
  );
}

export function CloseGlyph({ ...props }: GlyphProps) {
  return (
    <Glyph {...props}>
      <path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6" strokeWidth={1.8} />
    </Glyph>
  );
}

export function SparkleGlyph({ filled, ...props }: GlyphProps) {
  return (
    <Glyph filled={filled} {...props}>
      <path
        d="M12 2.6c.5 4.36 2.44 6.3 6.8 6.8-4.36.5-6.3 2.44-6.8 6.8-.5-4.36-2.44-6.3-6.8-6.8 4.36-.5 6.3-2.44 6.8-6.8Z"
        fill={filled ? 'currentColor' : 'none'}
      />
      <path
        d="M18.4 15.2c.25 2.06 1.14 2.95 3.2 3.2-2.06.25-2.95 1.14-3.2 3.2-.25-2.06-1.14-2.95-3.2-3.2 2.06-.25 2.95-1.14 3.2-3.2Z"
        fill={filled ? 'currentColor' : 'none'}
      />
    </Glyph>
  );
}

export function ShieldGlyph({ filled, ...props }: GlyphProps) {
  return (
    <Glyph filled={filled} {...props}>
      <path
        d="M12 2.5 4.6 5.4a1.4 1.4 0 0 0-.9 1.3v5.1c0 4.3 3 7.7 8.3 9.7 5.3-2 8.3-5.4 8.3-9.7V6.7a1.4 1.4 0 0 0-.9-1.3L12 2.5Z"
        fill={filled ? 'currentColor' : 'none'}
      />
      {!filled && <path d="m8.9 11.9 2.2 2.2 4.1-4.4" />}
    </Glyph>
  );
}

/* -------------------------------- Brand --------------------------------- */

/** The SOCIALY monogram: an engraved "S" inside a fine double ring. */
export function SocialyMonogram({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true" {...props}>
      <circle cx="32" cy="32" r="29.5" stroke="currentColor" strokeOpacity="0.32" strokeWidth="0.9" />
      <circle cx="32" cy="32" r="25.2" stroke="currentColor" strokeOpacity="0.16" strokeWidth="0.9" />
      <path
        d="M41.8 23.3c-2.1-2.4-5.4-3.8-9.2-3.8-6.1 0-10.6 3.1-10.6 7.9 0 4.3 3.2 6.5 8.6 7.7l2.6.6c2.8.6 4 1.4 4 2.9 0 1.8-1.8 2.9-4.7 2.9-3.2 0-5.6-1.2-7.3-3.5l-3.9 3.4c2.6 3.4 6.3 5.1 11.1 5.1 6.6 0 11.1-3.2 11.1-8.3 0-4.4-3-6.7-9-8l-2.7-.5c-2.6-.6-3.7-1.3-3.7-2.6 0-1.6 1.7-2.6 4.4-2.6 2.4 0 4.4.9 5.9 2.8l3.4-4Z"
        fill="currentColor"
      />
      <circle cx="47.5" cy="17.5" r="1.6" fill="currentColor" fillOpacity="0.75" />
    </svg>
  );
}
