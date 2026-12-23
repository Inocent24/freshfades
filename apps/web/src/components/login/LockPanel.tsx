import { motion, useReducedMotion } from "motion/react"
import freshFadesLogo from "@/assets/freshfades-logo-small.webp"

export type LoginStatus = "idle" | "success"

const EASE = [0.23, 1, 0.32, 1] as const

/** Pure SVG padlock with gradients; aria-hidden because it is decoration only. */
function Padlock() {
    return (
        <svg viewBox="0 0 200 240" className="h-full w-full overflow-visible" aria-hidden="true" focusable="false">
            <defs>
                <linearGradient id="ffl-body" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.55" stopColor="#f1f2f8" />
                    <stop offset="1" stopColor="#d3d7e2" />
                </linearGradient>
                <linearGradient id="ffl-shackle" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#8d939f" />
                    <stop offset="0.3" stopColor="#f4f5f8" />
                    <stop offset="0.55" stopColor="#b9bdc7" />
                    <stop offset="1" stopColor="#7c8290" />
                </linearGradient>
                <radialGradient id="ffl-hole" cx="0.5" cy="0.4" r="0.7">
                    <stop offset="0" stopColor="#4a4f5c" />
                    <stop offset="1" stopColor="#14161d" />
                </radialGradient>
                <radialGradient id="ffl-dot" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" stopColor="#9db8ff" />
                    <stop offset="1" stopColor="#2f5bff" />
                </radialGradient>
                <filter id="ffl-shadow" x="-30%" y="-30%" width="160%" height="170%">
                    <feDropShadow dx="0" dy="10" stdDeviation="9" floodColor="#6b7388" floodOpacity="0.35" />
                </filter>
                <filter id="ffl-glow" x="-200%" y="-200%" width="500%" height="500%">
                    <feGaussianBlur stdDeviation="3.5" />
                </filter>
            </defs>
            <g filter="url(#ffl-shadow)">
                <path d="M50 108 V74 a50 50 0 0 1 100 0 V108" fill="none" stroke="url(#ffl-shackle)" strokeWidth="19" strokeLinecap="round" />
                <path d="M59 106 V74 a41 41 0 0 1 82 0" fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="20" y="100" width="160" height="124" rx="30" fill="url(#ffl-body)" />
                <rect x="21.5" y="101.5" width="157" height="121" rx="28.5" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="2" />
            </g>
            <circle cx="100" cy="150" r="19" fill="#e6e8f0" />
            <circle cx="100" cy="150" r="15" fill="url(#ffl-hole)" />
            <rect x="95" y="156" width="10" height="26" rx="5" fill="url(#ffl-hole)" />
            <circle cx="156" cy="124" r="9" fill="#2f5bff" opacity="0.55" filter="url(#ffl-glow)" />
            <circle cx="156" cy="124" r="4.5" fill="url(#ffl-dot)" />
        </svg>
    )
}

/** Card's left panel: a 3D padlock that turns into a tick on success, tiny status labels. */
export function LockPanel({ status = "idle" }: { status?: LoginStatus }) {
    const reduced = useReducedMotion()
    const success = status === "success"

    return (
        <div className="relative flex shrink-0 flex-col justify-between overflow-hidden rounded-[22px] bg-card p-5 neu-inset max-md:p-3 lg:w-1/2 lg:p-6 lg:min-h-[420px]">
            <div className="relative z-[2] flex items-center gap-2.5 lg:gap-3">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-8 w-auto shrink-0 object-contain lg:h-12" />
                <div>
                    <p className="font-display text-xs font-bold tracking-[1px] text-foreground lg:text-base">FRESHFADES</p>
                    <p className="text-[12px] text-muted-foreground">Shaves &amp; Cuts</p>
                </div>
            </div>

            <div className="relative z-[1] flex flex-1 flex-col items-center justify-center py-1 md:py-3 lg:py-6">
                <div className="relative h-[112px] w-[112px] md:h-[160px] md:w-[160px] lg:h-[250px] lg:w-[250px]">
                  <div className="absolute left-1/2 top-1/2 flex h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 items-center justify-center max-md:scale-[0.45] md:max-lg:scale-[0.64]">
                    {/* Concentric rings; they pulse outward on success. */}
                    {[0, 1, 2].map((i) => (
                        <motion.span
                            key={i}
                            aria-hidden="true"
                            className="absolute rounded-full border border-foreground/10"
                            style={{ width: 150 + i * 46, height: 150 + i * 46 }}
                            animate={success && !reduced ? { scale: [1, 1.35, 1], opacity: [1, 0.2, 1] } : { scale: 1, opacity: 1 }}
                            transition={success && !reduced ? { duration: 0.8, delay: 0.3 + i * 0.1, repeat: 1, ease: EASE } : { duration: 0 }}
                        />
                    ))}

                    <motion.div
                        aria-hidden="true"
                        className="relative h-[190px] w-[160px]"
                        animate={
                            success
                                ? reduced
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.6, filter: "blur(10px)" }
                                : reduced
                                  ? { opacity: 1 }
                                  : { opacity: 1, scale: 1, filter: "blur(0px)", y: [0, -7, 0] }
                        }
                        transition={
                            success
                                ? { duration: reduced ? 0.15 : 0.25, ease: EASE }
                                : { y: { duration: 7, repeat: Infinity, ease: "easeInOut" }, duration: 0.3 }
                        }
                    >
                        <Padlock />
                    </motion.div>

                    <motion.div
                        aria-hidden="true"
                        className="absolute flex h-[104px] w-[104px] items-center justify-center rounded-full bg-card neu-raised"
                        initial={false}
                        animate={success ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 0.6 }}
                        transition={{ duration: reduced ? 0.15 : 0.3, delay: success && !reduced ? 0.1 : 0, ease: EASE }}
                    >
                        <svg viewBox="0 0 48 48" className="h-12 w-12" fill="none">
                            <motion.path
                                d="M12 25 L21 34 L37 15"
                                stroke="#16a34a"
                                strokeWidth="4.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={false}
                                animate={success ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
                                transition={{ duration: reduced ? 0.1 : 0.35, delay: success && !reduced ? 0.4 : 0, ease: EASE }}
                            />
                        </svg>
                    </motion.div>
                  </div>
                </div>
            </div>

            <div className="relative z-[2] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <p className="whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.04em] text-muted-foreground lg:tracking-[0.14em]">Secure access</p>
                <p className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold uppercase tracking-[0.04em] text-muted-foreground lg:tracking-[0.14em]">
                    <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.7)]" />
                    System protected
                </p>
            </div>
        </div>
    )
}
