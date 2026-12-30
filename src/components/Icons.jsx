const fill = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true }
const line = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export const IconPause = (p) => (
  <svg {...fill} {...p}>
    <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
  </svg>
)
export const IconPlay = (p) => (
  <svg {...fill} {...p}>
    <path d="M8 5v14l11-7z" />
  </svg>
)
export const IconNext = (p) => (
  <svg {...fill} {...p}>
    <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
  </svg>
)
export const IconStop = (p) => (
  <svg {...fill} {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2" />
  </svg>
)
export const IconClose = (p) => (
  <svg {...line} {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
export const IconReplay = (p) => (
  <svg {...line} {...p}>
    <path d="M20 12a8 8 0 1 1-2.6-5.9" />
    <path d="M20 4v5h-5" />
  </svg>
)
export const IconTune = (p) => (
  <svg {...line} {...p}>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </svg>
)
export const IconCheck = (p) => (
  <svg {...line} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
)
export const IconNote = (p) => (
  <svg {...fill} {...p}>
    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
  </svg>
)
export const IconEye = (p) => (
  <svg {...line} {...p}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

export const IconBack = (p) => (
  <svg {...line} {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
)
export const IconArrowRight = (p) => (
  <svg {...line} {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
)
export const IconChevronL = (p) => (
  <svg {...line} {...p}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
)
export const IconChevronR = (p) => (
  <svg {...line} {...p}>
    <path d="M9 6l6 6-6 6" />
  </svg>
)
export const IconChecklist = (p) => (
  <svg {...line} {...p}>
    <path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17M11 6h10M11 12h10M11 18h10" />
  </svg>
)
export const IconCheckCircle = (p) => (
  <svg {...line} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l3 3 5-6" />
  </svg>
)
export const IconCancel = (p) => (
  <svg {...line} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9 9l6 6M15 9l-6 6" />
  </svg>
)
export const IconBulb = (p) => (
  <svg {...line} {...p}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" />
  </svg>
)
export const IconCards = (p) => (
  <svg {...line} {...p}>
    <rect x="3" y="6" width="14" height="14" rx="2" />
    <path d="M7 3h12a2 2 0 012 2v12" />
  </svg>
)

export const IconPalette = (p) => (
  <svg {...line} {...p}>
    <path d="M12 3a9 9 0 100 18c1.4 0 2-.9 2-1.7 0-.9-.6-1.2-.6-2.1 0-.9.7-1.6 1.7-1.6H17a4 4 0 004-4c0-4.4-4-8.6-9-8.6z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="10" cy="7" r="1" />
    <circle cx="15" cy="7" r="1" />
  </svg>
)
export const IconUpload = (p) => (
  <svg {...line} {...p}>
    <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
  </svg>
)
export const IconImage = (p) => (
  <svg {...line} {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M21 16l-5-5-8 9" />
  </svg>
)

export const IconTrophy = (p) => (
  <svg {...line} {...p}>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
    <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
  </svg>
)
export const IconRefresh = (p) => (
  <svg {...line} {...p}>
    <path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5L20 15M20 20v-5h-5" />
  </svg>
)
