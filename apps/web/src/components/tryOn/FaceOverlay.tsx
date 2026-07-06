import { useEffect, useState } from "react"
import type { FaceMesh, NormalizedLandmarkList, Results } from "@mediapipe/face_mesh"
import type { TryOnStyle } from "@/components/tryOn/StyleSelector"

// UMD bundle: loaded as a script (Vite can't import it as ESM); assets resolved from the same CDN.
const MEDIAPIPE_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4"

declare global {
    interface Window {
        FaceMesh?: new (config: { locateFile: (file: string) => string }) => FaceMesh
    }
}

let faceMeshScript: Promise<void> | null = null

function loadFaceMeshScript(): Promise<void> {
    if (!faceMeshScript) {
        faceMeshScript = new Promise((resolve, reject) => {
            const script = document.createElement("script")
            script.src = `${MEDIAPIPE_CDN}/face_mesh.js`
            script.onload = () => resolve()
            script.onerror = () => reject(new Error("Failed to load the face detection engine"))
            document.head.appendChild(script)
        })
    }
    return faceMeshScript
}

export type DetectionStatus = "detecting" | "ready" | "no-face" | "error"

interface DetectionResult {
    photoSrc: string
    image: HTMLImageElement
    /** Null while detection is still running — the bare photo previews immediately. */
    landmarks: NormalizedLandmarkList | null
}

export function FaceOverlay({ photoSrc, style, canvasRef, onStatus }: {
    photoSrc: string
    style: TryOnStyle
    canvasRef: React.RefObject<HTMLCanvasElement | null>
    onStatus: (status: DetectionStatus) => void
}) {
    // Keyed by photoSrc so a result from a previous photo is never mistaken for
    // the current one — no explicit "reset" setState call is needed on photo change.
    const [result, setResult] = useState<DetectionResult | null>(null)
    const [overlayEl, setOverlayEl] = useState<HTMLImageElement | null>(null)

    // Effect A: load the photo and run face detection exactly once per photo.
    useEffect(() => {
        let cancelled = false

        const run = async () => {
            onStatus("detecting")
            try {
                const imageEl = new Image()
                imageEl.src = photoSrc
                await new Promise<void>((resolve, reject) => {
                    imageEl.onload = () => resolve()
                    imageEl.onerror = () => reject(new Error("Failed to load the photo"))
                })
                if (cancelled) return
                setResult({ photoSrc, image: imageEl, landmarks: null })

                await loadFaceMeshScript()
                if (cancelled) return

                const mesh = new window.FaceMesh!({ locateFile: (file) => `${MEDIAPIPE_CDN}/${file}` })
                mesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 })
                const results = await new Promise<Results>((resolve) => {
                    mesh.onResults(resolve)
                    void mesh.send({ image: imageEl })
                })
                mesh.close()
                if (cancelled) return

                const face = results.multiFaceLandmarks?.[0]
                if (!face || face.length === 0) {
                    onStatus("no-face")
                    return
                }

                setResult({ photoSrc, image: imageEl, landmarks: face })
                onStatus("ready")
            } catch {
                if (!cancelled) onStatus("error")
            }
        }

        void run()

        return () => {
            cancelled = true
        }
    }, [photoSrc, onStatus])

    // Load the overlay art whenever the selected style changes.
    useEffect(() => {
        let cancelled = false
        const img = new Image()
        img.onload = () => {
            if (!cancelled) setOverlayEl(img)
        }
        img.src = style.src
        return () => {
            cancelled = true
        }
    }, [style.src])

    // Effect B: draw the photo + rotated/positioned overlay onto the canvas.
    // Ignores a stale result left over from a previous photo via the photoSrc guard.
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || !result || result.photoSrc !== photoSrc) return

        const { image, landmarks } = result
        const width = image.naturalWidth
        const height = image.naturalHeight
        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, width, height)
        ctx.drawImage(image, 0, 0)
        if (!landmarks || !overlayEl) return

        const forehead = landmarks[10]
        const leftTemple = landmarks[234]
        const rightTemple = landmarks[454]
        const chin = landmarks[152]

        const left = { x: leftTemple.x * width, y: leftTemple.y * height }
        const right = { x: rightTemple.x * width, y: rightTemple.y * height }
        const foreheadPx = { x: forehead.x * width, y: forehead.y * height }
        const chinPx = { x: chin.x * width, y: chin.y * height }

        const faceWidth = Math.hypot(right.x - left.x, right.y - left.y)
        const angle = Math.atan2(right.y - left.y, right.x - left.x)
        const anchor = style.anchor === "hair" ? foreheadPx : chinPx

        const w = faceWidth * style.widthScale
        const h = w * style.aspect

        ctx.save()
        ctx.translate(anchor.x, anchor.y)
        ctx.rotate(angle)
        ctx.drawImage(overlayEl, -w / 2, -h * style.offsetY, w, h)
        ctx.restore()
    }, [result, photoSrc, overlayEl, style, canvasRef])

    return <canvas ref={canvasRef} className="w-full h-auto" />
}
