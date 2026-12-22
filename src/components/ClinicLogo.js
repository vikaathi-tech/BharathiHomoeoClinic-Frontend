import React, { useId } from 'react'

const imageDirectory = process.env.PUBLIC_URL + '/images'
export const clinicMark = imageDirectory + '/bharathi-mark.png'

export default function ClinicLogo({ className, dark = false }) {
  const id = useId()

  return (
    <svg
      className={className}
      viewBox="0 0 920 267"
      width="920"
      height="267"
      role="img"
      aria-label="Dr Bharathi’s Homeo Care"
    >
      <defs>
        <filter id={`${id}-ink`} colorInterpolationFilters="sRGB">
          {/* Recover each ink's coverage from its color difference. White contributes no ink. */}
          <feColorMatrix
            in="SourceGraphic"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4.5 0 4.5 0 0"
            result="blueCoverage"
          />
          <feFlood floodColor={dark ? '#b5d8ef' : '#16415d'} />
          <feComposite in2="blueCoverage" operator="in" result="blueInk" />
          <feColorMatrix
            in="SourceGraphic"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.3 0 -2.3 0 0"
            result="orangeCoverage"
          />
          <feFlood floodColor={dark ? '#efaa7c' : '#ad603b'} />
          <feComposite in2="orangeCoverage" operator="in" result="orangeInk" />
          <feMerge>
            <feMergeNode in="blueInk" />
            <feMergeNode in="orangeInk" />
          </feMerge>
        </filter>
        <clipPath id={`${id}-wordmark`}>
          <rect x="280" width="640" height="267" />
        </clipPath>
        <clipPath id={`${id}-mark`}>
          <circle cx="137" cy="134" r="118" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-wordmark)`}>
        <image
          href={imageDirectory + '/bharathi-logo.png'}
          width="920"
          height="267"
          filter={`url(#${id}-ink)`}
        />
      </g>
      <image
        href={clinicMark}
        x="9"
        y="6"
        width="256"
        height="256"
        clipPath={`url(#${id}-mark)`}
      />
    </svg>
  )
}
