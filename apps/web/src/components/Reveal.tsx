import { motion } from "motion/react"
import type { ReactNode } from "react"

/**
 * Fades and slides content up into place the first time it scrolls into view.
 * `index` staggers multiple siblings (e.g. cards in a grid) by 100ms each.
 */
export function Reveal({ children, index = 0, className }: { children: ReactNode; index?: number; className?: string }) {
    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6, ease: "easeOut", delay: index * 0.1 }}
        >
            {children}
        </motion.div>
    )
}
