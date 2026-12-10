/* Ícones SVG do protótipo original (front-puro/js/store.js → ICON). */
import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

const stroke = (width: number, children: ReactNode, extra: IconProps = {}) =>
  function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...extra}
        {...props}
      >
        {children}
      </svg>
    );
  };

const filled = (children: ReactNode) =>
  function Icon(props: IconProps) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
        {children}
      </svg>
    );
  };

export const IconSearch = stroke(2.2, <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
export const IconCart = stroke(2, <><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2l2.4 11.2a1.6 1.6 0 0 0 1.6 1.3h8.6a1.6 1.6 0 0 0 1.6-1.2L21 8H6.2" /></>);
export const IconWhatsapp = filled(<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />);
export const IconInstagram = stroke(2, <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></>);
export const IconBack = stroke(2.4, <path d="m15 18-6-6 6-6" />);
export const IconChevronRight = stroke(2.6, <path d="m9 18 6-6-6-6" />);
export const IconClose = stroke(2.2, <path d="M18 6 6 18M6 6l12 12" />);
export const IconTrash = stroke(2, <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />);
export const IconPlus = stroke(2.4, <path d="M12 5v14M5 12h14" />);
export const IconEdit = stroke(2, <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>);
export const IconBox = stroke(2, <><path d="M21 8 12 3 3 8v8l9 5 9-5Z" /><path d="m3 8 9 5 9-5M12 13v8" /></>);
export const IconFolder = stroke(2, <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />);
export const IconGrid = stroke(2.2, <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
export const IconGear = stroke(2, <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></>);
export const IconEye = stroke(2, <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>);
export const IconImage = stroke(2, <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></>);
export const IconVideo = stroke(2, <><rect x="2" y="5" width="14" height="14" rx="3" /><path d="m16 10 6-3v10l-6-3" /></>);
export const IconPlay = filled(<path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.7L9.5 4.6A1 1 0 0 0 8 5.5Z" />);
export const IconStore = stroke(2, <path d="M3 9 4.5 4h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6" />);
export const IconSun = stroke(2, <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>);
export const IconMoon = stroke(2, <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />);
export const IconLogout = stroke(2, <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>);
export const IconUsers = stroke(2, <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" /></>);
export const IconMinus = stroke(2.4, <path d="M5 12h14" />);
export const IconMenu = stroke(2.2, <path d="M4 7h16M4 12h16M4 17h16" />);
export const IconTag = stroke(2, <><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z" /><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor" /></>);
export const IconChat = stroke(2, <path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5Z" />);
export const IconTruck = stroke(2, <><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></>);
export const IconBrush = stroke(2, <><path d="M9.5 14.5 18 6a2.1 2.1 0 0 1 3 3l-8.5 8.5" /><path d="M7 15c-2 0-3 1.5-3 3.5V20h1.5C8 20 9.5 18.5 9.5 16.5 9.5 15.6 8.4 15 7 15Z" /></>);
export const IconBadge = stroke(2, <><circle cx="12" cy="9" r="6" /><path d="m8.5 13.8-1.5 7.2 5-2.5 5 2.5-1.5-7.2" /></>);
export const IconEyeOff = stroke(2, <><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3 3l18 18" /></>);
export const IconArrowUpRight = stroke(2.2, <path d="M7 17 17 7M8 7h9v9" />);
export const IconFile = stroke(2, <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></>);
export const IconCopy = stroke(2, <><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></>);
export const IconLink = stroke(2, <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>);
export const IconDownload = stroke(2, <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />);
export const IconShare = stroke(2, <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4" /></>);
export const IconCheck = stroke(2.4, <path d="M20 6 9 17l-5-5" />);
export const IconClock = stroke(2, <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const IconChart = stroke(2, <><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 6-6" /></>);
export const IconSparkles = stroke(2, <><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8Z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z" /></>);
export const IconSend = stroke(2, <><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4Z" /></>);
export const IconBolt = stroke(2, <path d="M13 2 4 14h7l-1 8 9-12h-7Z" />);
export const IconPhone = stroke(2, <><rect x="7" y="2" width="10" height="20" rx="2.5" /><path d="M11 18h2" /></>);
export const IconMonitor = stroke(2, <><rect x="2" y="4" width="20" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></>);
export const IconGlobe = stroke(2, <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>);
export const IconThumbUp = stroke(2, <><path d="M7 10v11H4V10Z" /><path d="M7 10l4-7a2 2 0 0 1 3 1.7V9h5.2a2 2 0 0 1 2 2.3l-1.2 7.5a2 2 0 0 1-2 1.7H7" /></>);
export const IconThumbDown = stroke(2, <><path d="M17 14V3h3v11Z" /><path d="M17 14l-4 7a2 2 0 0 1-3-1.7V15H4.8a2 2 0 0 1-2-2.3L4 5.2A2 2 0 0 1 6 3.5h11" /></>);
export const IconMore = stroke(2.4, <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>);
export const IconFlame = stroke(2, <path d="M12 22a7 7 0 0 0 7-7c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8a7 7 0 0 0 7 7Z" />);
export const IconFilter = stroke(2, <path d="M3 5h18l-7 8v6l-4 2v-8Z" />);
export const IconSidebar = stroke(2, <><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M9 4v16" /></>);
export const IconExpand = stroke(2, <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />);
export const IconShrink = stroke(2, <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />);
export const IconUser = stroke(2, <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>);
export const IconChevronDown = stroke(2, <path d="m6 9 6 6 6-6" />);
export const IconMegaphone = stroke(2, <><path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1Z" /><path d="M17 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12" /></>);
export const IconInfo = stroke(2, <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5v.5" /></>);
export const IconExternal = stroke(2, <><path d="M14 4h6v6M20 4l-9 9" /><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" /></>);
export const IconAlert = stroke(2, <><path d="M12 3 2 20h20Z" /><path d="M12 10v4M12 17v.5" /></>);
