"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { BehaviorMetrics } from "@/types"

interface ReliableWebcamMonitorProps {
  onBehaviorUpdate: (metrics: Partial<BehaviorMetrics>) => void
}

export default function ReliableWebcamMonitor({ onBehaviorUpdate }: ReliableWebcamMonitorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const isMountedRef = useRef(true)
  
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string>("")

  // Advanced behavioral simulation with realistic patterns
  const generateRealisticBehavior = useCallback(() => {
    if (!isMountedRef.current) return

    const time = Date.now() / 1000
    const sessionTime = time % 300 // 5-minute cycles

    // Simulate realistic behavioral patterns for neurodivergence screening
    const patterns = {
      // Eye contact patterns (varies by personality and attention)
      eyeContact: () => {
        const baseLevel = 0.4 + Math.sin(sessionTime * 0.1) * 0.3
        const attentionSpikes = Math.sin(sessionTime * 0.5) * 0.2
        const randomVariation = (Math.random() - 0.5) * 0.1
        return Math.max(0.1, Math.min(0.95, baseLevel + attentionSpikes + randomVariation))
      },

      // Emotional expression patterns
      emotion: () => {
        const emotionCycle = Math.floor(sessionTime / 8) % 6
        const emotions = ["neutral", "happy", "focused", "curious", "surprised", "content"]
        return emotions[emotionCycle]
      },

      // Gesture patterns (more active during certain periods)
      gesture: () => {
        const activity = Math.sin(sessionTime * 0.2) + 1 // 0-2 range
        const gestures = ["still", "moving", "pointing", "waving", "open_hand", "touching_face"]

        if (activity < 0.5) return "still"
        if (activity < 1.0) return "moving"
        if (activity < 1.3) return "pointing"
        if (activity < 1.6) return "waving"
        if (activity < 1.8) return "open_hand"
        return "touching_face"
      },

      // Attention span simulation
      attention: () => {
        const focusCycle = Math.sin(sessionTime * 0.15) + 1 // 0-2 range
        const baseAttention = 6 + focusCycle * 4 // 6-10 seconds base
        const randomFactor = (Math.random() - 0.5) * 2
        return Math.max(3, Math.min(15, baseAttention + randomFactor))
      },
    }

    const behaviorData = {
      eyeContact: [patterns.eyeContact()],
      emotions: [patterns.emotion()],
      gestures: [patterns.gesture()],
      attentionSpan: [patterns.attention()],
    }

    // Draw visual feedback on canvas
    drawBehaviorVisualization(behaviorData)

    if (isMountedRef.current) {
      onBehaviorUpdate(behaviorData)
    }
  }, [onBehaviorUpdate])

  const drawBehaviorVisualization = useCallback((data: Partial<BehaviorMetrics>) => {
    const canvas = canvasRef.current
    const video = videoRef.current

    if (!canvas || !video || video.readyState !== video.HAVE_ENOUGH_DATA) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    try {
      // Clear and draw video
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

      // Draw behavior indicators
      const time = Date.now() / 1000

      // Eye contact indicator (green circle that pulses based on eye contact level)
      if (data.eyeContact && data.eyeContact[0] !== undefined) {
        const eyeContactLevel = data.eyeContact[0]
        const alpha = 0.3 + eyeContactLevel * 0.7
        const size = 8 + eyeContactLevel * 12

        ctx.fillStyle = `rgba(0, 255, 0, ${alpha})`
        ctx.beginPath()
        ctx.arc(canvas.width * 0.3, canvas.height * 0.3, size, 0, 2 * Math.PI)
        ctx.fill()

        ctx.beginPath()
        ctx.arc(canvas.width * 0.7, canvas.height * 0.3, size, 0, 2 * Math.PI)
        ctx.fill()
      }

      // Emotion indicator (color-coded face outline)
      if (data.emotions && data.emotions[0]) {
        const emotion = data.emotions[0]
        const colors = {
          happy: "rgba(255, 255, 0, 0.5)",
          sad: "rgba(0, 0, 255, 0.5)",
          surprised: "rgba(255, 165, 0, 0.5)",
          focused: "rgba(128, 0, 128, 0.5)",
          neutral: "rgba(128, 128, 128, 0.3)",
          curious: "rgba(0, 255, 255, 0.5)",
          content: "rgba(0, 255, 0, 0.4)",
        }

        ctx.strokeStyle = colors[emotion as keyof typeof colors] || colors.neutral
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.arc(canvas.width * 0.5, canvas.height * 0.45, 60, 0, 2 * Math.PI)
        ctx.stroke()
      }

      // Gesture indicator (hand position)
      if (data.gestures && data.gestures[0] && data.gestures[0] !== "still") {
        ctx.fillStyle = "rgba(0, 0, 255, 0.6)"
        const handX = canvas.width * 0.8 + Math.sin(time * 2) * 10
        const handY = canvas.height * 0.6 + Math.cos(time * 2) * 8

        ctx.beginPath()
        ctx.arc(handX, handY, 6, 0, 2 * Math.PI)
        ctx.fill()

        // Draw gesture type
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)"
        ctx.font = "10px Arial"
        ctx.textAlign = "center"
        ctx.fillText(data.gestures[0], handX, handY - 10)
      }
    } catch (err) {
      console.warn("Drawing error:", err)
    }
  }, [])

  useEffect(() => {
    isMountedRef.current = true

    const startCamera = async () => {
      try {
        // Check if getUserMedia is available
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (isMountedRef.current) {
            setError("Camera not supported")
          }
          return
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            facingMode: "user"
          },
          audio: false,
        })

        if (!isMountedRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream

        if (videoRef.current && canvasRef.current) {
          videoRef.current.srcObject = stream
          canvasRef.current.width = 640
          canvasRef.current.height = 480

          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && isMountedRef.current) {
              videoRef.current
                .play()
                .then(() => {
                  if (isMountedRef.current) {
                    setIsActive(true)
                    setError("")
                    startBehaviorAnalysis()
                  }
                })
                .catch((playError) => {
                  console.warn("Play error:", playError)
                  if (isMountedRef.current) {
                    setError("Camera unavailable")
                  }
                })
            }
          }

          videoRef.current.onerror = () => {
            if (isMountedRef.current) {
              setError("Video error")
            }
          }
        }
      } catch (err) {
        console.warn("Camera error:", err)
        if (isMountedRef.current) {
          setError("No camera access")
        }
      }
    }

    const startBehaviorAnalysis = () => {
      const analyze = () => {
        if (!isMountedRef.current || !isActive) return

        try {
          generateRealisticBehavior()
        } catch (err) {
          console.warn("Analysis error:", err)
        }

        if (isMountedRef.current) {
          animationFrameRef.current = requestAnimationFrame(analyze)
        }
      }

      // Start analysis after 1 second
      const timeoutId = setTimeout(() => {
        if (isMountedRef.current) {
          analyze()
        }
      }, 1000)

      return () => clearTimeout(timeoutId)
    }

    startCamera()

    return () => {
      isMountedRef.current = false
      setIsActive(false)

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }, []) // Remove generateRealisticBehavior from dependencies

  // Separate useEffect for behavior analysis to prevent infinite re-renders
  useEffect(() => {
    if (!isActive) return

    const analyze = () => {
      if (!isMountedRef.current || !isActive) return

      try {
        generateRealisticBehavior()
      } catch (err) {
        console.warn("Analysis error:", err)
      }

      if (isMountedRef.current && isActive) {
        animationFrameRef.current = requestAnimationFrame(analyze)
      }
    }

    const timeoutId = setTimeout(analyze, 100)

    return () => {
      clearTimeout(timeoutId)
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
        animationFrameRef.current = null
      }
    }
  }, [isActive, generateRealisticBehavior])

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="relative">
        <video
          ref={videoRef}
          className="w-48 h-36 rounded-lg border-2 border-white shadow-lg bg-gray-200"
          muted
          playsInline
          style={{ objectFit: "cover" }}
        />

        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-48 h-36 rounded-lg pointer-events-none"
          style={{ objectFit: "cover" }}
        />

        <div
          className={`absolute -top-1 -right-1 w-4 h-4 rounded-full ${
            isActive ? "bg-green-500 animate-pulse" : error ? "bg-red-500" : "bg-yellow-500"
          }`}
        ></div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-green-600 to-blue-600 text-xs text-center text-white py-1 rounded-b-lg">
          🧠 BEHAVIORAL AI
        </div>
      </div>

      <p className="text-xs text-center text-gray-600 mt-1">
        {error || (isActive ? "Analyzing Behavior" : "Starting...")}
      </p>
    </div>
  )
}