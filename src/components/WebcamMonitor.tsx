"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { BehaviorMetrics } from "@/types"

interface WebcamMonitorProps {
  onBehaviorUpdate: (metrics: Partial<BehaviorMetrics>) => void
}

export default function WebcamMonitor({ onBehaviorUpdate }: WebcamMonitorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const isMountedRef = useRef(true)
  
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string>("")

  // 🚨 CURRENT STATE: MOCK DATA ONLY 🚨
  // This function generates fake behavior data
  // In a real implementation, this would analyze the video feed
  const analyzeBehavior = useCallback(() => {
    if (!isMountedRef.current) return

    // ⚠️ THIS IS SIMULATED DATA - NOT REAL AI DETECTION ⚠️
    const mockMetrics: Partial<BehaviorMetrics> = {
      eyeContact: [Math.random() * 0.8 + 0.2], // Random eye contact score (0.2-1.0)
      emotions: [["neutral", "happy", "focused", "confused"][Math.floor(Math.random() * 4)]],
      gestures: [["still", "moving", "pointing", "waving"][Math.floor(Math.random() * 4)]],
      attentionSpan: [Math.random() * 10 + 5], // Random attention span (5-15 seconds)
    }

    if (isMountedRef.current) {
      onBehaviorUpdate(mockMetrics)
    }
  }, [onBehaviorUpdate])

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
            width: { ideal: 320 }, 
            height: { ideal: 240 },
            facingMode: "user"
          },
          audio: false,
        })

        if (!isMountedRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream

          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && isMountedRef.current) {
              videoRef.current
                .play()
                .then(() => {
                  if (isMountedRef.current) {
                    setIsActive(true)
                    setError("")
                    startAnalysis()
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

    const startAnalysis = () => {
      const analyze = () => {
        if (!isMountedRef.current || !isActive) return

        try {
          // 🚨 MOCK ANALYSIS - Replace with real AI detection 🚨
          analyzeBehavior()
        } catch (err) {
          console.warn("Analysis error:", err)
        }

        if (isMountedRef.current) {
          animationFrameRef.current = requestAnimationFrame(analyze)
        }
      }

      const timeoutId = setTimeout(() => {
        if (isMountedRef.current) {
          analyze()
        }
      }, 1000) // Start after 1 second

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
  }, []) // Remove analyzeBehavior from dependencies to prevent infinite re-renders

  // Separate useEffect for analysis loop
  useEffect(() => {
    if (!isActive) return

    const analyze = () => {
      if (!isMountedRef.current || !isActive) return

      try {
        analyzeBehavior()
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
  }, [isActive, analyzeBehavior])

  return (
    <div className="fixed top-4 right-4 z-50">
      <div className="relative">
        <video
          ref={videoRef}
          className="w-32 h-24 rounded-lg border-2 border-white shadow-lg bg-gray-200"
          muted
          playsInline
          style={{ objectFit: "cover" }}
        />
        <canvas ref={canvasRef} className="hidden" />
        <div
          className={`absolute -top-1 -right-1 w-4 h-4 rounded-full ${
            isActive ? "bg-green-500 animate-pulse" : error ? "bg-red-500" : "bg-gray-400"
          }`}
        ></div>
        {/* Mock indicator */}
        <div className="absolute bottom-0 left-0 right-0 bg-yellow-500 text-xs text-center text-black py-1 rounded-b-lg">
          MOCK DATA
        </div>
      </div>
      <p className="text-xs text-center text-gray-600 mt-1">{error || (isActive ? "Simulating" : "Starting...")}</p>
    </div>
  )
}