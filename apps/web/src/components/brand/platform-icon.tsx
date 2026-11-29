import type { PlatformId } from "@skulint/core";
import { cn } from "@/lib/utils";

export function PlatformIcon({
  platform,
  size = 15,
  className,
}: {
  platform: PlatformId;
  size?: number;
  className?: string;
}) {
  switch (platform) {
    case "amazon":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("shrink-0", className)}
        >
          {/* Crisp "a" + iconic Amazon smile arrow */}
          <path
            d="M15.4 13.8c0 1.4.04 2.57.76 3.56.13.18.14.37-.01.51l-1.5 1.29c-.17.15-.39.12-.54-.04-.71-.62-.98-1.26-1.27-2.06-1.2 1.22-2.05 1.59-3.6 1.59-1.84 0-3.27-1.14-3.27-3.41 0-1.78.96-2.99 2.34-3.58 1.19-.52 2.86-.62 4.13-.76v-.28c0-.52.04-1.14-.27-1.59-.27-.4-.78-.57-1.23-.57-.84 0-1.58.43-1.76 1.32-.04.2-.18.39-.38.4l-2.12-.23c-.18-.04-.38-.18-.33-.45C6.84 6.57 9.2 5.7 11.2 5.7c1.05 0 2.42.28 3.25 1.07 1.05.98.95 2.29.95 3.71v3.32Zm-2.96-1.08c-1.04.04-2.16.22-2.78.83-.44.43-.54 1.05-.54 1.63 0 .82.49 1.34 1.27 1.34.86 0 1.53-.44 1.88-1.16.34-.7.17-1.66.17-2.64Z"
            fill="currentColor"
          />
          <path
            d="M3.2 18.8c2.65 1.95 6.38 2.9 9.65 2.9 2.66 0 5.66-.78 7.82-2.18.34-.22.05-.65-.31-.5-2.37 1.01-5.16 1.52-7.55 1.52-3.23 0-6.58-.86-9.19-2.36-.35-.2-.77.36-.42.62Z"
            fill="#FF9900"
          />
          <path
            d="M21.45 17.65c-.34-.44-2.25-.21-3.11-.11-.26.03-.3-.2-.06-.36 1.52-1.07 4.02-.76 4.31-.4.29.36-.08 2.86-1.5 4.05-.22.18-.43.08-.33-.16.32-.8 1.03-2.58.69-3.02Z"
            fill="#FF9900"
          />
        </svg>
      );

    case "tiktok_shop":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("shrink-0", className)}
        >
          <path
            d="M16.6 5.8A4.3 4.3 0 0 1 14.3 2.5h-2.9v11.7a2.5 2.5 0 1 1-1.8-2.4V8.8a5.4 5.4 0 1 0 4.7 5.4V8.4a7.1 7.1 0 0 0 4.2 1.4V6.9a4.3 4.3 0 0 1-1.9-1.1Z"
            fill="#25F4EE"
            transform="translate(-0.9 -0.7)"
          />
          <path
            d="M16.6 5.8A4.3 4.3 0 0 1 14.3 2.5h-2.9v11.7a2.5 2.5 0 1 1-1.8-2.4V8.8a5.4 5.4 0 1 0 4.7 5.4V8.4a7.1 7.1 0 0 0 4.2 1.4V6.9a4.3 4.3 0 0 1-1.9-1.1Z"
            fill="#FE2C55"
            transform="translate(0.9 0.7)"
          />
          <path
            d="M16.6 5.8A4.3 4.3 0 0 1 14.3 2.5h-2.9v11.7a2.5 2.5 0 1 1-1.8-2.4V8.8a5.4 5.4 0 1 0 4.7 5.4V8.4a7.1 7.1 0 0 0 4.2 1.4V6.9a4.3 4.3 0 0 1-1.9-1.1Z"
            fill="currentColor"
          />
        </svg>
      );

    case "walmart":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("shrink-0", className)}
        >
          {/* Walmart 6-ray spark */}
          <g stroke="#0071DC" strokeWidth="2.4" strokeLinecap="round">
            <line x1="12" y1="3" x2="12" y2="7.5" />
            <line x1="12" y1="16.5" x2="12" y2="21" />
            <line x1="4.2" y1="7.5" x2="8.1" y2="9.75" />
            <line x1="15.9" y1="14.25" x2="19.8" y2="16.5" />
            <line x1="19.8" y1="7.5" x2="15.9" y2="9.75" />
            <line x1="8.1" y1="14.25" x2="4.2" y2="16.5" />
          </g>
          <circle cx="12" cy="12" r="1.6" fill="#FFC220" />
        </svg>
      );

    case "gmc":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("shrink-0", className)}
        >
          {/* Official 4-color Google G mark */}
          <path
            d="M21.35 12.23c0-.72-.06-1.41-.18-2.07H12v3.92h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.7 2.91-4.2 2.91-7.24Z"
            fill="#4285F4"
          />
          <path
            d="M12 21.75c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.59-1.99.94-3.31.94-2.55 0-4.71-1.72-5.48-4.04H3.28v2.52A9.75 9.75 0 0 0 12 21.75Z"
            fill="#34A853"
          />
          <path
            d="M6.52 13.84A5.86 5.86 0 0 1 6.2 12c0-.64.11-1.26.32-1.84V7.64H3.28A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.06 1.03 4.36l3.24-2.52Z"
            fill="#FBBC05"
          />
          <path
            d="M12 6.12c1.43 0 2.72.49 3.73 1.46l2.8-2.8C16.83 3.2 14.63 2.25 12 2.25A9.75 9.75 0 0 0 3.28 7.64l3.24 2.52C7.29 7.84 9.45 6.12 12 6.12Z"
            fill="#EA4335"
          />
        </svg>
      );

    case "etsy":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={cn("shrink-0", className)}
        >
          <rect x="2" y="2" width="20" height="20" rx="5" fill="#F1641E" />
          <path
            d="M8.4 7.3h7.1l.3 2.7h-.9c-.35-1.15-.85-1.65-2.15-1.65h-2.1v3.1h1.75c.95 0 1.3-.35 1.55-1.2h.8v3.4h-.8c-.25-.9-.6-1.2-1.55-1.2h-1.75v3.25h2.25c1.3 0 1.95-.55 2.4-1.85h.9l-.35 2.9H8.4v-.75c1-.1 1.15-.35 1.15-1.25V9.3c0-.9-.15-1.15-1.15-1.25V7.3Z"
            fill="#FFFFFF"
          />
        </svg>
      );
  }
}
