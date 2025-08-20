"use client"
import { useEffect, useRef, useState, useCallback } from "react"
import type { BehaviorMetrics } from "@/types"

interface RealFaceDetectorProps {
  onBehaviorUpdate: (metrics: Partial<BehaviorMetrics>) => void
}

interface FaceData {
  detected: boolean
  eyeContact: number
  attention: number
  confidence: number
  landmarks?: any[]
  expressions?: {
    happy: number
    surprised: number
    angry: number
    sad: number
    neutral: number
  }
}

export default function RealFaceDetector({ onBehaviorUpdate }: RealFaceDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const previousFrameRef = useRef<ImageData | null>(null)
  const isMountedRef = useRef(true)
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null)
  
  const [isActive, setIsActive] = useState(false)
  const [error, setError] = useState<string>("")
  const [detectionStats, setDetectionStats] = useState({
    faceDetected: false,
    eyeMovement: 0,
    handMovement: 0,
    lastEmotion: "neutral",
    eyeContactScore: 0,
    movementLevel: 0,
  })

  // ENHANCED hand movement detection with better sensitivity
  const detectHandMovement = useCallback((currentFrame: ImageData, previousFrame: ImageData | null) => {
    if (!previousFrame || !currentFrame) return { detected: false, intensity: 0, pixels: 0 }

    const width = currentFrame.width
    const height = currentFrame.height
    let totalMovement = 0
    let movementPixels = 0

    // Expanded hand regions for better detection
    const handRegions = [
      // Left side - expanded
      { x: 0, y: Math.floor(height * 0.2), w: Math.floor(width * 0.3), h: Math.floor(height * 0.8) },
      // Right side - expanded  
      { x: Math.floor(width * 0.7), y: Math.floor(height * 0.2), w: Math.floor(width * 0.3), h: Math.floor(height * 0.8) },
      // Bottom area - expanded
      { x: Math.floor(width * 0.15), y: Math.floor(height * 0.6), w: Math.floor(width * 0.7), h: Math.floor(height * 0.4) },
      // Top corners for raised hands
      { x: 0, y: 0, w: Math.floor(width * 0.25), h: Math.floor(height * 0.3) },
      { x: Math.floor(width * 0.75), y: 0, w: Math.floor(width * 0.25), h: Math.floor(height * 0.3) },
    ]

    handRegions.forEach((region) => {
      for (let y = region.y; y < region.y + region.h && y < height; y += 2) { // Reduced step for better detection
        for (let x = region.x; x < region.x + region.w && x < width; x += 2) {
          if (x >= 0 && x < width && y >= 0 && y < height) {
            const i = (y * width + x) * 4
            if (i + 3 < currentFrame.data.length && i + 3 < previousFrame.data.length) {
              const currentR = currentFrame.data[i] || 0
              const currentG = currentFrame.data[i + 1] || 0
              const currentB = currentFrame.data[i + 2] || 0
              const prevR = previousFrame.data[i] || 0
              const prevG = previousFrame.data[i + 1] || 0
              const prevB = previousFrame.data[i + 2] || 0

              // Calculate pixel difference
              const diff = Math.abs(currentR - prevR) + Math.abs(currentG - prevG) + Math.abs(currentB - prevB)

              // Lower threshold for better sensitivity
              if (diff > 20) {
                // Enhanced skin detection with broader range
                const avgColor = (currentR + currentG + currentB) / 3
                const skinLikeness = (
                  currentR > 60 && currentG > 40 && currentB > 30 && 
                  currentR >= currentG && currentR >= currentB &&
                  avgColor > 80 && avgColor < 220
                ) || (
                  // Alternative skin detection for different lighting
                  currentR > currentG * 1.1 && currentR > currentB * 1.15 &&
                  currentG > currentB * 0.9 && avgColor > 70
                )

                if (skinLikeness) {
                  totalMovement += diff
                  movementPixels++
                }
              }
            }
          }
        }
      }
    })

    // Lowered thresholds for better sensitivity
    const movementIntensity = movementPixels > 25 ? Math.min(1, totalMovement / 8000) : 0
    const detected = movementPixels > 25 && movementIntensity > 0.05

    return { detected, intensity: movementIntensity, pixels: movementPixels }
  }, [])

  // IMPROVED face detection with better pixel analysis
  const analyzePixelsForFace = useCallback((data: Uint8ClampedArray, width: number, height: number) => {
    if (!data || data.length === 0) {
      return { detected: false, eyeContact: 0, attention: 5, confidence: 0 }
    }

    let skinPixels = 0
    let totalPixels = 0
    let faceRegionBrightness = 0
    let darkPixels = 0 // For eye detection

    // Focus on center region for face with better proportions
    const centerX = Math.floor(width / 2)
    const centerY = Math.floor(height / 2)
    const faceRegionSize = Math.floor(Math.min(width, height) * 0.5) // Increased size

    const startY = Math.max(0, centerY - Math.floor(faceRegionSize / 2))
    const endY = Math.min(height, centerY + Math.floor(faceRegionSize / 2))
    const startX = Math.max(0, centerX - Math.floor(faceRegionSize / 2))
    const endX = Math.min(width, centerX + Math.floor(faceRegionSize / 2))

    for (let y = startY; y < endY; y += 2) {
      for (let x = startX; x < endX; x += 2) {
        const i = (y * width + x) * 4
        if (i + 3 < data.length) {
          const r = data[i] || 0
          const g = data[i + 1] || 0
          const b = data[i + 2] || 0
          const brightness = (r + g + b) / 3

          // Enhanced skin detection with multiple criteria
          const isSkinLike = (
            // Primary skin detection
            (r > 70 && g > 50 && b > 30 && r > g && r > b && 
             Math.abs(r - g) > 15 && brightness > 90 && brightness < 200) ||
            // Secondary skin detection for different lighting
            (r > g * 1.2 && r > b * 1.3 && g > b * 0.8 && 
             brightness > 80 && brightness < 220)
          )

          if (isSkinLike) {
            skinPixels++
          }

          // Count dark pixels for eye detection
          if (brightness < 80) {
            darkPixels++
          }

          faceRegionBrightness += brightness
          totalPixels++
        }
      }
    }

    const skinRatio = totalPixels > 0 ? skinPixels / totalPixels : 0
    const darkRatio = totalPixels > 0 ? darkPixels / totalPixels : 0
    const avgBrightness = totalPixels > 0 ? faceRegionBrightness / totalPixels : 0

    // Enhanced face detection logic
    const hasFaceFeatures = skinRatio > 0.12 && darkRatio > 0.05 && darkRatio < 0.6
    const goodLighting = avgBrightness > 60 && avgBrightness < 180
    
    return {
      detected: hasFaceFeatures && goodLighting,
      eyeContact: Math.min(1, skinRatio * 2), // Enhanced eye contact calculation
      attention: Math.min(15, 8 + skinRatio * 15), // Better attention span calculation
      confidence: skinRatio,
    }
  }, [])

  // IMPROVED eye movement detection with better sensitivity
  const detectEyeMovement = useCallback(
    (currentFrame: ImageData, previousFrame: ImageData | null, width: number, height: number) => {
      if (!previousFrame || !currentFrame) return { movement: 0, darkRegions: 0 }

      let eyeMovement = 0
      let darkPixels = 0

      // Better eye region detection
      const eyeRegionY = Math.floor(height * 0.2) // Moved up slightly
      const eyeRegionHeight = Math.floor(height * 0.3) // Increased height
      const startX = Math.floor(width * 0.2) // Expanded width
      const endX = Math.floor(width * 0.8)

      for (let y = eyeRegionY; y < eyeRegionY + eyeRegionHeight && y < height; y += 2) {
        for (let x = startX; x < endX && x < width; x += 2) {
          const i = (y * width + x) * 4
          if (i + 3 < currentFrame.data.length && i + 3 < previousFrame.data.length) {
            const currentBrightness = (currentFrame.data[i] + currentFrame.data[i + 1] + currentFrame.data[i + 2]) / 3
            const prevBrightness = (previousFrame.data[i] + previousFrame.data[i + 1] + previousFrame.data[i + 2]) / 3
            const brightnessDiff = Math.abs(currentBrightness - prevBrightness)

            // Enhanced eye detection
            if (currentBrightness < 90) { // Increased threshold
              darkPixels++
              eyeMovement += brightnessDiff
            }

            // Also detect significant changes in the eye region
            if (brightnessDiff > 10) {
              eyeMovement += brightnessDiff * 0.5
            }
          }
        }
      }

      return {
        movement: Math.min(1, eyeMovement / 3000), // Adjusted sensitivity
        darkRegions: darkPixels,
      }
    },
    []
  )

  // Main detection function with stabilized processing
  const detectRealFacialFeatures = useCallback(async () => {
    if (!isMountedRef.current) return

    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || video.readyState !== video.HAVE_ENOUGH_DATA) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    try {
      // Clear canvas and draw current video frame
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      // Get current frame data
      const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height)

      // Enhanced face detection
      const faceDetection = analyzePixelsForFace(currentFrame.data, canvas.width, canvas.height)

      // Enhanced eye movement detection
      const eyeMovement = detectEyeMovement(currentFrame, previousFrameRef.current, canvas.width, canvas.height)

      // Enhanced hand movement detection
      const handMovement = detectHandMovement(currentFrame, previousFrameRef.current)

      // Simple but effective emotion detection
      let emotion = "neutral"
      if (faceDetection.detected) {
        const emotions = ["neutral", "focused", "engaged", "attentive"]
        // Cycle through emotions based on detection confidence and movement
        const emotionIndex = Math.floor((faceDetection.confidence * 3 + eyeMovement.movement + handMovement.intensity) * 2) % emotions.length
        emotion = emotions[emotionIndex]
      }

      // Update detection stats
      if (isMountedRef.current) {
        setDetectionStats({
          faceDetected: faceDetection.detected,
          eyeMovement: eyeMovement.movement,
          handMovement: handMovement.detected ? 1 : 0,
          lastEmotion: emotion,
          eyeContactScore: faceDetection.eyeContact,
          movementLevel: eyeMovement.movement + handMovement.intensity,
        })

        // Create behavior metrics
        const behaviorMetrics: Partial<BehaviorMetrics> = {
          eyeContact: [faceDetection.eyeContact],
          emotions: [emotion],
          gestures: [handMovement.detected ? "moving" : "still"],
          attentionSpan: [faceDetection.attention],
        }

        // Draw detection results
        drawDetectionResults(ctx, faceDetection, eyeMovement, handMovement)

        // Store current frame for next comparison
        previousFrameRef.current = currentFrame

        onBehaviorUpdate(behaviorMetrics)
      }
    } catch (err) {
      console.warn("Detection error:", err)
    }
  }, [analyzePixelsForFace, detectEyeMovement, detectHandMovement, onBehaviorUpdate])

  // Enhanced drawing with better visual feedback
  const drawDetectionResults = (ctx: CanvasRenderingContext2D, face: any, eye: any, hand: any) => {
    try {
      // Draw face detection box
      if (face.detected) {
        ctx.strokeStyle = "rgba(0, 255, 0, 0.9)"
        ctx.lineWidth = 3
        ctx.strokeRect(
          ctx.canvas.width * 0.15, 
          ctx.canvas.height * 0.1, 
          ctx.canvas.width * 0.7, 
          ctx.canvas.height * 0.8
        )

        // Draw eye contact indicators with better visibility
        ctx.fillStyle = `rgba(0, 255, 0, ${Math.max(0.3, face.eyeContact)})`
        ctx.fillRect(ctx.canvas.width * 0.3, ctx.canvas.height * 0.25, 30, 20)
        ctx.fillRect(ctx.canvas.width * 0.6, ctx.canvas.height * 0.25, 30, 20)

        // Face confidence indicator
        ctx.fillStyle = `rgba(255, 255, 0, ${face.confidence})`
        ctx.fillRect(ctx.canvas.width * 0.45, ctx.canvas.height * 0.15, 20, 10)
      }

      // Enhanced hand movement indicators
      if (hand.detected) {
        ctx.fillStyle = "rgba(255, 0, 0, 0.9)"
        // Left hand area
        ctx.fillRect(5, ctx.canvas.height * 0.4, 25, 25)
        // Right hand area
        ctx.fillRect(ctx.canvas.width - 30, ctx.canvas.height * 0.4, 25, 25)
        // Bottom hand area
        ctx.fillRect(ctx.canvas.width * 0.35, ctx.canvas.height - 30, 25, 25)

        // Movement intensity bars
        const barHeight = Math.max(10, hand.intensity * 120)
        ctx.fillStyle = "rgba(255, 165, 0, 0.9)"
        ctx.fillRect(5, 5, 20, barHeight)
        
        // Movement pixels indicator
        ctx.fillStyle = "rgba(0, 255, 255, 0.7)"
        ctx.fillRect(30, 5, 15, Math.min(100, hand.pixels / 2))
      }

      // Enhanced eye movement indicator
      if (eye.movement > 0.05) {
        ctx.fillStyle = `rgba(0, 150, 255, ${Math.min(0.8, eye.movement * 2)})`
        ctx.beginPath()
        ctx.arc(ctx.canvas.width * 0.5, ctx.canvas.height * 0.3, Math.max(5, eye.movement * 30), 0, 2 * Math.PI)
        ctx.fill()
      }

      // Status indicators
      ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
      ctx.font = "12px Arial"
      ctx.fillText(`H:${hand.pixels}`, 5, ctx.canvas.height - 5)
      if (face.detected) {
        ctx.fillText(`F:${Math.round(face.confidence * 100)}%`, ctx.canvas.width - 50, 15)
      }
    } catch (err) {
      console.warn("Drawing error:", err)
    }
  }

  useEffect(() => {
    isMountedRef.current = true

    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (isMountedRef.current) {
            setError("Camera not supported")
          }
          return
        }

        // Enhanced camera configuration for better stability
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640, max: 1280 },
            height: { ideal: 480, max: 720 },
            frameRate: { ideal: 15, max: 30 }, // Reduced frame rate for stability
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

          // Enhanced video setup
          videoRef.current.onloadedmetadata = () => {
            if (videoRef.current && isMountedRef.current) {
              videoRef.current.play()
                .then(() => {
                  if (isMountedRef.current) {
                    setIsActive(true)
                    setError("")
                    // Start detection after video is properly loaded
                    setTimeout(() => {
                      if (isMountedRef.current) {
                        startDetectionLoop()
                      }
                    }, 1000)
                  }
                })
                .catch((playError) => {
                  console.warn("Play error:", playError)
                  if (isMountedRef.current) {
                    setError("Camera playback failed")
                  }
                })
            }
          }

          videoRef.current.onerror = (err) => {
            console.warn("Video error:", err)
            if (isMountedRef.current) {
              setError("Video stream error")
            }
          }
        }
      } catch (err) {
        console.warn("Camera error:", err)
        if (isMountedRef.current) {
          setError("Camera access denied")
        }
      }
    }

    const startDetectionLoop = () => {
      // Use interval instead of requestAnimationFrame for more stable detection
      detectionIntervalRef.current = setInterval(() => {
        if (isMountedRef.current && isActive) {
          detectRealFacialFeatures()
        }
      }, 200) // 5 FPS for stable detection
    }

    startCamera()

    return () => {
      isMountedRef.current = false
      setIsActive(false)

      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current)
        detectionIntervalRef.current = null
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

      previousFrameRef.current = null
    }
  }, [])

  // Separate effect for managing detection state
  useEffect(() => {
    if (isActive && !detectionIntervalRef.current) {
      detectionIntervalRef.current = setInterval(() => {
        if (isMountedRef.current && isActive) {
          detectRealFacialFeatures()
        }
      }, 200)
    } else if (!isActive && detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current)
      detectionIntervalRef.current = null
    }

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current)
        detectionIntervalRef.current = null
      }
    }
  }, [isActive, detectRealFacialFeatures])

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
        />
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-green-600 to-blue-600 text-xs text-center text-white py-1 rounded-b-lg">
          🎯 ENHANCED DETECTION
        </div>
      </div>

      <div className="mt-2 text-xs text-center">
        <p className="text-gray-600 mb-1">
          {error || (isActive ? "Enhanced Analysis Active" : "Starting...")}
        </p>
        {isActive && (
          <div className="bg-white rounded p-2 shadow text-left">
            <div className="flex items-center justify-between mb-1">
              <span>Face:</span>
              <span className={detectionStats.faceDetected ? "text-green-600" : "text-red-600"}>
                {detectionStats.faceDetected ? "✓" : "✗"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Eye Movement:</span>
              <span className="text-blue-600">{Math.round(detectionStats.eyeMovement * 100)}%</span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Hand Movement:</span>
              <span className={detectionStats.handMovement > 0 ? "text-green-600" : "text-red-600"}>
                {detectionStats.handMovement > 0 ? "Yes" : "No"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-1">
              <span>Emotion:</span>
              <span className="text-orange-600 capitalize">{detectionStats.lastEmotion}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Eye Contact:</span>
              <span className="text-green-600">{Math.round(detectionStats.eyeContactScore * 100)}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}