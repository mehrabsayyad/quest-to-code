export interface CrestProps {
  className?: string
}

/** Stage-one crest: an engraved shield, drawn rather than borrowed. */
export function Crest({ className }: CrestProps) {
  return (
    <svg
      viewBox="0 0 40 44"
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <path
        d="M20 2 37 7v14c0 10-7 17-17 21C10 38 3 31 3 21V7Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M20 6.5 33 10.4v10.6c0 8-5.4 13.8-13 17.2-7.6-3.4-13-9.2-13-17.2V10.4Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.7"
        opacity="0.55"
      />
      <path d="M20 13v14M14 20h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M8 10.5 14 8M8 15l4-1.6M26 8l6 2.5M28 13.4 32 15M9 24l4 1.6M27 25.6l4-1.6"
        stroke="currentColor"
        strokeWidth="0.7"
        opacity="0.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
