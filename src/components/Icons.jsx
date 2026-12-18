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
