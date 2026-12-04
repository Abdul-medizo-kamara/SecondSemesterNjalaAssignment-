"use client";

import { motion } from "framer-motion";

/**
 * The registrar's rubber stamp — hand-drawn SVG, displaced with turbulence so
 * the ink breaks up the way a real rubber die does on fibrous paper.
 */
export function RegistrarStamp({ size = 150 }: { size?: number }) {
  return (
    <motion.svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label="Office of the Registrar — official stamp"
      initial={{ opacity: 0, scale: 1.7, rotate: -26 }}
      animate={{ opacity: 0.92, scale: 1, rotate: -8 }}
      transition={{ type: "spring", stiffness: 210, damping: 13, delay: 0.35 }}
      style={{ mixBlendMode: "multiply" }}
    >
      <defs>
        <filter id="stamp-rough" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="3" seed="9" result="t" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="t"
            scale="2.6"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <path id="stamp-arc-top" d="M100,100 m-76,0 a76,76 0 1,1 152,0" fill="none" />
        <path id="stamp-arc-bottom" d="M100,100 m-62,0 a62,62 0 1,0 124,0" fill="none" />
      </defs>

      <g filter="url(#stamp-rough)" fill="#c0402a" stroke="#c0402a">
        <circle cx="100" cy="100" r="94" fill="none" strokeWidth="3.5" />
        <circle cx="100" cy="100" r="86" fill="none" strokeWidth="1.4" />

        <text
          fontFamily="Archivo, sans-serif"
          fontSize="15.5"
          fontWeight="700"
          letterSpacing="2.6"
          stroke="none"
        >
          <textPath href="#stamp-arc-top" startOffset="50%" textAnchor="middle">
            OFFICE OF THE REGISTRAR
          </textPath>
        </text>

        <text
          fontFamily="Archivo, sans-serif"
          fontSize="12"
          fontWeight="600"
          letterSpacing="4"
          stroke="none"
        >
          <textPath href="#stamp-arc-bottom" startOffset="50%" textAnchor="middle">
            MERIDIAN STATE UNIVERSITY
          </textPath>
        </text>

        <path d="M40 92 H160" strokeWidth="1.6" fill="none" />
        <path d="M40 128 H160" strokeWidth="1.6" fill="none" />

        <text
          x="100"
          y="86"
          textAnchor="middle"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="34"
          fontWeight="800"
          letterSpacing="1"
          stroke="none"
        >
          MSU
        </text>
        <text
          x="100"
          y="118"
          textAnchor="middle"
          fontFamily="Archivo, sans-serif"
          fontSize="11"
          fontWeight="700"
          letterSpacing="3.4"
          stroke="none"
        >
          EST. 1897
        </text>
        <text
          x="100"
          y="146"
          textAnchor="middle"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="11"
          fontWeight="500"
          letterSpacing="2"
          stroke="none"
        >
          FALL 2026
        </text>
        <path
          d="M100 156 l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-2.9-5.4 2.9 1.2-6-4.5-4.2 6.1-.8z"
          stroke="none"
        />
      </g>
    </motion.svg>
  );
}

/** Small stamped mark that lands in a ledger row once a record is cleared. */
export function ClearedMark({ date }: { date: string }) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.5, rotate: -18 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      transition={{ type: "spring", stiffness: 320, damping: 15 }}
      className="caps inline-flex items-center gap-1 border border-stamp px-1.5 py-[2px] text-stamp"
      style={{ mixBlendMode: "multiply" }}
    >
      Cleared · {date}
    </motion.span>
  );
}
