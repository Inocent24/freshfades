import { cn } from "@/lib/utils"

interface ToolDecorProps {
    src: string
    width: number
    height: number
    className: string
    eager?: boolean
}

export function ToolDecor({ src, width, height, className, eager }: ToolDecorProps) {
    return (
        <img
            src={src}
            width={width}
            height={height}
            alt=""
            aria-hidden="true"
            decoding="async"
            loading={eager ? "eager" : "lazy"}
            draggable={false}
            className={cn("pointer-events-none absolute w-auto max-w-none select-none drop-shadow-[0_9px_12px_rgba(20,14,8,0.3)]", className)}
        />
    )
}
