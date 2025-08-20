"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { BehaviorMetrics } from "@/types"

interface MediaPipeDetectorProps {
  onBehaviorUpdate: (metrics: Partial<BehaviorMetrics>) => void
}

// Extend Window interface for MediaPipe globals
declare global {
  interface Window {
    Holistic: any
    Camera: any
    drawingUtils: any
  }
}

// MediaPipe detection using CDN (works in browser)
export default function MediaPipeDetector({ onBehaviorUpdate }: MediaPipeDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const holisticRef = useRef<any>(null)
  const cameraRef = useRef<any>(null)

  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string>("")
  const [mediaPipeLoaded, setMediaPipeLoaded] = useState(false)
  const [loadingStep, setLoadingStep] = useState<string>("Initializing...")
  const [detectionStats, setDetectionStats] = useState({
    faceDetected: false,
    eyeMovement: 0,
    handMovement: 0,
    lastEmotion: "neutral",
    eyeContactScore: 0,
    overallMotion: 0,
    handsCount: 0,
    faceConfidence: 0,
  })

  // Load MediaPipe from CDN with better error handling
  const loadMediaPipe = useCallback(async () => {
    try {
      setLoadingStep("Loading MediaPipe scripts...")
      
      // Load MediaPipe scripts in order with retry logic
      const scripts = [
        "https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js",
        "https://cdn.jsdelivr.net/npm/@mediapipe/control_utils/control_utils.js",
        "https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js",
        "https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js"
      ]

      for (const script of scripts) {
        await loadScriptWithRetry(script, 3)
      }

      setLoadingStep("Initializing MediaPipe...")
      
      // Wait for MediaPipe to be available
      let attempts = 0
      while (!window.Holistic && attempts < 50) {
        await new Promise(resolve => setTimeout(resolve, 100))
        attempts++
      }

      if (!window.Holistic) {
        throw new Error("MediaPipe Holistic failed to load")
      }

      setMediaPipeLoaded(true)
      setLoadingStep("MediaPipe ready!")
      console.log("✅ MediaPipe loaded successfully!")
    } catch (error) {
      console.error("❌ MediaPipe loading failed:", error)
      setError(`MediaPipe loading failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }, [])

  const loadScriptWithRetry = async (src: string, maxRetries: number): Promise<void> => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        await loadScript(src)
        return
      } catch (error) {
        console.warn(`Attempt ${attempt} failed for ${src}:`, error)
        if (attempt === maxRetries) {
          throw new Error(`Failed to load ${src} after ${maxRetries} attempts`)
        }
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt))
      }
    }
  }

  const loadScript = (src: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        resolve()
        return
      }

      const script = document.createElement("script")
      script.src = src
      script.crossOrigin = "anonymous"
      script.onload = () => resolve()
      script.onerror = () => reject(new Error(`Failed to load ${src}`))
      document.head.appendChild(script)
    })
  }

  // Initialize MediaPipe Holistic with better error handling
  const initializeMediaPipe = useCallback(async () => {
    if (!mediaPipeLoaded || !window.Holistic || !videoRef.current) {
      console.log("MediaPipe not ready:", { mediaPipeLoaded, hasHolistic: !!window.Holistic, hasVideo: !!videoRef.current })
      return
    }

    try {
      setLoadingStep("Creating Holistic model...")
      
      const holistic = new window.Holistic({
        locateFile: (file: string) => {
          return `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`
        },
      })

      setLoadingStep("Configuring Holistic options...")
      
      holistic.setOptions({
        selfieMode: true,
        modelComplexity: 1, // Reduced complexity for better performance
        smoothLandmarks: true,
        enableSegmentation: false,
        smoothSegmentation: false,
        refineFaceLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5,
      })

      setLoadingStep("Setting up results handler...")
      
      holistic.onResults((results: any) => {
        processMediaPipeResults(results)
      })

      holisticRef.current = holistic

      setLoadingStep("Starting camera...")
      
      // Start processing video
      if (window.Camera) {
        const camera = new window.Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && holisticRef.current) {
              try {
                await holisticRef.current.send({ image: videoRef.current })
              } catch (err) {
                console.warn("Frame processing error:", err)
              }
            }
          },
          width: 640,
          height: 480,
          selfieMode: true,
        })
        
        cameraRef.current = camera
        await camera.start()
      }

      setLoadingStep("MediaPipe active!")
      console.log("✅ MediaPipe Holistic initialized!")
    } catch (error) {
      console.error("❌ MediaPipe initialization failed:", error)
      setError(`MediaPipe initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }, [mediaPipeLoaded])

  // Process MediaPipe results with better error handling
  const processMediaPipeResults = useCallback(
    (results: any) => {
      try {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height)

        // Draw video frame
        if (videoRef.current) {
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
        }

        let faceDetected = false
        let eyeContactScore = 0
        let handsCount = 0
        let emotion = "neutral"
        let handMovement = 0

        // Process face landmarks
        if (results.faceLandmarks && results.faceLandmarks.length > 0) {
          faceDetected = true

          // Draw face landmarks
          ctx.fillStyle = "rgba(0, 255, 0, 0.8)"
          results.faceLandmarks.forEach((landmark: any) => {
            if (landmark && typeof landmark.x === 'number' && typeof landmark.y === 'number') {
              ctx.beginPath()
              ctx.arc(landmark.x * canvas.width, landmark.y * canvas.height, 1, 0, 2 * Math.PI)
              ctx.fill()
            }
          })

          // Calculate eye contact (simplified)
          const leftEye = results.faceLandmarks[33]
          const rightEye = results.faceLandmarks[263]
          const noseTip = results.faceLandmarks[1]

          if (leftEye && rightEye && noseTip) {
            const eyeDistance = Math.abs(leftEye.x - rightEye.x)
            const symmetry = Math.abs((leftEye.x + rightEye.x) / 2 - noseTip.x)
            eyeContactScore = Math.max(0, Math.min(1, 1 - symmetry * 5))
          }

          // Simple emotion detection based on mouth landmarks
          const mouthLeft = results.faceLandmarks[61]
          const mouthRight = results.faceLandmarks[291]
          const mouthTop = results.faceLandmarks[13]
          const mouthBottom = results.faceLandmarks[14]

          if (mouthLeft && mouthRight && mouthTop && mouthBottom) {
            const mouthWidth = Math.abs(mouthLeft.x - mouthRight.x)
            const mouthHeight = Math.abs(mouthTop.y - mouthBottom.y)
            const ratio = mouthHeight / mouthWidth

            if (ratio > 0.3) emotion = "surprised"
            else if (mouthLeft.y < mouthTop.y && mouthRight.y < mouthTop.y) emotion = "happy"
            else if (mouthLeft.y > mouthBottom.y && mouthRight.y > mouthBottom.y) emotion = "sad"
            else emotion = "neutral"
          }

          // Draw face box
          ctx.strokeStyle = "rgba(0, 255, 0, 0.8)"
          ctx.lineWidth = 2
          ctx.strokeRect(canvas.width * 0.2, canvas.height * 0.2, canvas.width * 0.6, canvas.height * 0.6)
        }

        // Process hand landmarks
        if (results.leftHandLandmarks || results.rightHandLandmarks) {
          handMovement = 1

          if (results.leftHandLandmarks && results.leftHandLandmarks.length > 0) {
            handsCount++
            ctx.fillStyle = "rgba(255, 0, 0, 0.8)"
            results.leftHandLandmarks.forEach((landmark: any) => {
              if (landmark && typeof landmark.x === 'number' && typeof landmark.y === 'number') {
                ctx.beginPath()
                ctx.arc(landmark.x * canvas.width, landmark.y * canvas.height, 2, 0, 2 * Math.PI)
                ctx.fill()
              }
            })

            // Draw left hand box
            ctx.strokeStyle = "rgba(255, 0, 0, 0.8)"
            ctx.lineWidth = 2
            ctx.strokeRect(5, canvas.height * 0.4, 60, 60)
          }

          if (results.rightHandLandmarks && results.rightHandLandmarks.length > 0) {
            handsCount++
            ctx.fillStyle = "rgba(0, 0, 255, 0.8)"
            results.rightHandLandmarks.forEach((landmark: any) => {
              if (landmark && typeof landmark.x === 'number' && typeof landmark.y === 'number') {
                ctx.beginPath()
                ctx.arc(landmark.x * canvas.width, landmark.y * canvas.height, 2, 0, 2 * Math.PI)
                ctx.fill()
              }
            })

            // Draw right hand box
            ctx.strokeStyle = "rgba(0, 0, 255, 0.8)"
            ctx.lineWidth = 2
            ctx.strokeRect(canvas.width - 65, canvas.height * 0.4, 60, 60)
          }
        }

        // Update detection stats
        setDetectionStats({
          faceDetected,
          eyeMovement: eyeContactScore,
          handMovement,
          lastEmotion: emotion,
          eyeContactScore,
          overallMotion: handMovement + eyeContactScore,
          handsCount,
          faceConfidence: faceDetected ? 0.9 : 0,
        })

        // Create behavior metrics
        const behaviorMetrics: Partial<BehaviorMetrics> = {
          eyeContact: [eyeContactScore],
          emotions: [emotion],
          gestures: [handMovement > 0 ? "moving" : "still"],
          attentionSpan: [faceDetected ? 10 : 5],
        }

        onBehaviorUpdate(behaviorMetrics)

        // Broadcast raw MediaPipe results for consumers (e.g., GestureGame)
        try {
          const event = new CustomEvent("mediapipe:results", { detail: results })
          window.dispatchEvent(event)
        } catch (e) {
          // no-op if CustomEvent not available
        }

        // Draw detection info overlay
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)"
        ctx.fillRect(5, 5, 180, 90)

        ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
        ctx.font = "12px Arial"
        ctx.fillText(`Face: ${faceDetected ? "✓ DETECTED" : "✗ Not Found"}`, 10, 20)
        ctx.fillText(`Hands: ${handsCount}`, 10, 35)
        ctx.fillText(`Emotion: ${emotion}`, 10, 50)
        ctx.fillText(`Eye Contact: ${Math.round(eyeContactScore * 100)}%`, 10, 65)
        ctx.fillText(`Motion: ${Math.round((handMovement + eyeContactScore) * 50)}%`, 10, 80)
      } catch (error) {
        console.warn("Error processing MediaPipe results:", error)
      }
    },
    [onBehaviorUpdate],
  )

  useEffect(() => {
    loadMediaPipe()
  }, [loadMediaPipe])

  useEffect(() => {
    if (mediaPipeLoaded && isActive) {
      initializeMediaPipe()
    }
  }, [mediaPipeLoaded, isActive, initializeMediaPipe])

  useEffect(() => {
    let isMounted = true

    const startCamera = async () => {
      try {
        setLoadingStep("Requesting camera access...")
        
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
            facingMode: "user",
          },
          audio: false,
        })

        if (!isMounted) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }

        streamRef.current = stream

        if (videoRef.current && canvasRef.current) {
          videoRef.current.srcObject = stream
          canvasRef.current.width = 640
          canvasRef.current.height = 480

          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && isMounted) {
              setLoadingStep("Starting video playback...")
              videoRef.current
                .play()
                .then(() => {
                  setIsActive(true)
                  setError("")
                  setLoadingStep("Camera active!")
                })
                .catch((err) => {
                  console.error("Video play error:", err)
                  setError("Camera unavailable")
                })
            }
          }
        }
      } catch (err) {
        console.error("Camera access error:", err)
        if (isMounted) {
          setError("No camera access - please allow camera permissions")
        }
      }
    }

    startCamera()

    return () => {
      isMounted = false
      setIsActive(false)

      // Clean up MediaPipe resources
      if (cameraRef.current) {
        try {
          cameraRef.current.stop()
        } catch (err) {
          console.log("Camera cleanup error:", err)
        }
        cameraRef.current = null
      }

      if (holisticRef.current) {
        try {
          holisticRef.current.close()
        } catch (err) {
          console.log("Holistic cleanup error:", err)
        }
        holisticRef.current = null
      }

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
  }, [])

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
            isActive && mediaPipeLoaded ? "bg-green-500 animate-pulse" : error ? "bg-red-500" : "bg-yellow-500"
          }`}
        ></div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-purple-600 to-blue-600 text-xs text-center text-white py-1 rounded-b-lg">
          🚀 REAL MEDIAPIPE
        </div>
      </div>

      <div className="mt-2 text-xs text-center">
        <p className="text-gray-600 mb-1">
          {error || (!mediaPipeLoaded ? loadingStep : isActive ? "MediaPipe Active!" : "Starting...")}
        </p>

        {isActive && mediaPipeLoaded && (
          <div className="bg-white rounded p-2 shadow text-left">
            <div className="flex items-center justify-between mb-1">
              <span>Face:</span>
              <span className={detectionStats.faceDetected ? "text-green-600 font-bold" : "text-red-600"}>
                {detectionStats.faceDetected ? "✓ REAL DETECTED" : "✗ Not Found"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Hands:</span>
              <span className="text-blue-600 font-bold">{detectionStats.handsCount} detected</span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Hand Movement:</span>
              <span className={detectionStats.handMovement > 0 ? "text-green-600 font-bold" : "text-red-600"}>
                {detectionStats.handMovement > 0 ? "✓ MOVING" : "✗ Still"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Emotion:</span>
              <span className="text-orange-600 capitalize font-bold">{detectionStats.lastEmotion}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Eye Contact:</span>
              <span className="text-green-600 font-bold">{Math.round(detectionStats.eyeContactScore * 100)}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}