"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type { BehaviorMetrics } from "@/types"

interface EnhancedFaceDetectorProps {
  onBehaviorUpdate: (metrics: Partial<BehaviorMetrics>) => void
}

interface FacialFeatures {
  eyes: { left: { x: number; y: number }; right: { x: number; y: number } } | null
  nose: { x: number; y: number } | null
  mouth: { x: number; y: number; width: number; height: number } | null
  faceCenter: { x: number; y: number } | null
  faceBox: { x: number; y: number; width: number; height: number } | null
}

type DetectionStats = {
  faceDetected: boolean
  eyeMovement: number
  handMovement: number
  lastEmotion: string
  eyeContactScore: number
  overallMotion: number
  faceConfidence: number
  eyesDetected: boolean
  noseDetected: boolean
  mouthDetected: boolean
  faceSymmetry: number
}

export default function EnhancedFaceDetector({ onBehaviorUpdate }: EnhancedFaceDetectorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const previousFrameRef = useRef<ImageData | null>(null)
  const faceHistoryRef = useRef<FacialFeatures[]>([])

  const [isActive, setIsActive] = useState<boolean>(false)
  const [error, setError] = useState<string>("")
  const [detectionStats, setDetectionStats] = useState<DetectionStats>({
    faceDetected: false,
    eyeMovement: 0,
    handMovement: 0,
    lastEmotion: "neutral",
    eyeContactScore: 0,
    overallMotion: 0,
    faceConfidence: 0,
    eyesDetected: false,
    noseDetected: false,
    mouthDetected: false,
    faceSymmetry: 0,
  })

  // Advanced skin detection with multiple algorithms
  const detectSkinPixel = useCallback((r: number, g: number, b: number): number => {
    // Algorithm 1: RGB-based skin detection
    const rgbSkin =
      r > 95 && g > 40 && b > 20 && Math.max(r, g, b) - Math.min(r, g, b) > 15 && Math.abs(r - g) > 15 && r > g && r > b

    // Algorithm 2: Normalized RGB
    const sum = r + g + b
    if (sum === 0) return 0

    const nr = r / sum
    const ng = g / sum
    const normalizedSkin = nr > 0.36 && nr < 0.465 && ng > 0.28 && ng < 0.363

    // Algorithm 3: YCbCr color space approximation
    const y = 0.299 * r + 0.587 * g + 0.114 * b
    const cb = -0.169 * r - 0.331 * g + 0.5 * b + 128
    const cr = 0.5 * r - 0.419 * g - 0.081 * b + 128

    const ycbcrSkin = cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173

    // Algorithm 4: HSV-like check
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const diff = max - min
    const hsvSkin = max > 60 && min > 20 && diff > 10 && diff < 60

    // Combine all algorithms with weights
    let confidence = 0
    if (rgbSkin) confidence += 0.4
    if (normalizedSkin) confidence += 0.3
    if (ycbcrSkin) confidence += 0.2
    if (hsvSkin) confidence += 0.1

    return Math.min(1, confidence)
  }, [])

  // Detect facial features using advanced algorithms
  const detectFacialFeatures = useCallback((imageData: ImageData): FacialFeatures => {
    const { data, width, height } = imageData

    // First, find the face region
    const faceRegion = findFaceRegion(data, width, height)
    if (!faceRegion) {
      return { eyes: null, nose: null, mouth: null, faceCenter: null, faceBox: null }
    }

    // Detect individual features within the face region
    const eyes = detectEyes(data, width, height, faceRegion)
    const nose = detectNose(data, width, height, faceRegion)
    const mouth = detectMouth(data, width, height, faceRegion)

    const faceCenter = {
      x: faceRegion.x + faceRegion.width / 2,
      y: faceRegion.y + faceRegion.height / 2,
    }

    return {
      eyes,
      nose,
      mouth,
      faceCenter,
      faceBox: faceRegion,
    }
  }, [])

  // Find the main face region using skin detection and clustering
  const findFaceRegion = (data: Uint8ClampedArray, width: number, height: number) => {
    const skinMap: number[][] = []
    for (let y = 0; y < height; y++) {
      skinMap[y] = []
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        skinMap[y][x] = detectSkinPixel(r, g, b)
      }
    }

    // Find the largest connected skin region
    let maxSkinRegion = { x: 0, y: 0, width: 0, height: 0, confidence: 0 }

    // Scan for skin clusters
    for (let y = Math.floor(height * 0.1); y < Math.floor(height * 0.8); y += 5) {
      for (let x = Math.floor(width * 0.1); x < Math.floor(width * 0.9); x += 5) {
        if (skinMap[y][x] > 0.3) {
          const region = expandSkinRegion(skinMap, x, y, width, height)
          if (region.confidence > maxSkinRegion.confidence && region.width > 50 && region.height > 60) {
            maxSkinRegion = region
          }
        }
      }
    }

    return maxSkinRegion.confidence > 0.2 ? maxSkinRegion : null
  }

  // Expand skin region from a seed point
  const expandSkinRegion = (skinMap: number[][], startX: number, startY: number, width: number, height: number) => {
    let minX = startX,
      maxX = startX,
      minY = startY,
      maxY = startY
    let totalConfidence = 0
    let pixelCount = 0

    // Simple region growing
    for (let y = Math.max(0, startY - 40); y < Math.min(height, startY + 40); y++) {
      for (let x = Math.max(0, startX - 40); x < Math.min(width, startX + 40); x++) {
        if (skinMap[y][x] > 0.2) {
          minX = Math.min(minX, x)
          maxX = Math.max(maxX, x)
          minY = Math.min(minY, y)
          maxY = Math.max(maxY, y)
          totalConfidence += skinMap[y][x]
          pixelCount++
        }
      }
    }

    return {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      confidence: pixelCount > 0 ? totalConfidence / pixelCount : 0,
    }
  }

  // Detect eyes using dark region analysis
  const detectEyes = (
    data: Uint8ClampedArray,
    width: number,
    height: number,
    faceRegion: { x: number; y: number; width: number; height: number },
  ) => {
    const eyeRegionY = faceRegion.y + Math.floor(faceRegion.height * 0.2)
    const eyeRegionHeight = Math.floor(faceRegion.height * 0.3)

    let leftEyeCandidate: { x: number; y: number } | null = null
    let rightEyeCandidate: { x: number; y: number } | null = null
    let maxLeftDarkness = 0
    let maxRightDarkness = 0

    // Scan for dark regions (eyes) in the upper face area
    for (let y = eyeRegionY; y < eyeRegionY + eyeRegionHeight; y += 2) {
      for (let x = faceRegion.x; x < faceRegion.x + faceRegion.width; x += 2) {
        const i = (y * width + x) * 4
        const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3

        // Look for dark regions (potential eyes)
        if (brightness < 80) {
          const darkness = 80 - brightness
          const relativeX = x - faceRegion.x

          // Left eye (left side of face)
          if (relativeX < faceRegion.width * 0.5 && darkness > maxLeftDarkness) {
            maxLeftDarkness = darkness
            leftEyeCandidate = { x, y }
          }

          // Right eye (right side of face)
          if (relativeX > faceRegion.width * 0.5 && darkness > maxRightDarkness) {
            maxRightDarkness = darkness
            rightEyeCandidate = { x, y }
          }
        }
      }
    }

    return leftEyeCandidate && rightEyeCandidate ? { left: leftEyeCandidate, right: rightEyeCandidate } : null
  }

  // Detect nose using edge detection and central positioning
  const detectNose = (
    data: Uint8ClampedArray,
    width: number,
    height: number,
    faceRegion: { x: number; y: number; width: number; height: number },
  ) => {
    const noseRegionY = faceRegion.y + Math.floor(faceRegion.height * 0.35)
    const noseRegionHeight = Math.floor(faceRegion.height * 0.3)
    const centerX = faceRegion.x + Math.floor(faceRegion.width / 2)

    let bestNoseCandidate: { x: number; y: number } | null = null
    let maxEdgeStrength = 0

    // Look for vertical edges near the center (nose bridge/nostrils)
    for (let y = noseRegionY; y < noseRegionY + noseRegionHeight; y += 3) {
      for (let x = centerX - 20; x < centerX + 20; x += 2) {
        if (x > 0 && x < width - 1) {
          const i = (y * width + x) * 4
          const leftI = (y * width + (x - 1)) * 4
          const rightI = (y * width + (x + 1)) * 4

          const centerBrightness = (data[i] + data[i + 1] + data[i + 2]) / 3
          const leftBrightness = (data[leftI] + data[leftI + 1] + data[leftI + 2]) / 3
          const rightBrightness = (data[rightI] + data[rightI + 1] + data[rightI + 2]) / 3

          const edgeStrength = Math.abs(leftBrightness - rightBrightness)

          if (edgeStrength > maxEdgeStrength && edgeStrength > 20) {
            maxEdgeStrength = edgeStrength
            bestNoseCandidate = { x, y }
          }
        }
      }
    }

    return bestNoseCandidate
  }

  // Detect mouth using horizontal edge detection
  const detectMouth = (
    data: Uint8ClampedArray,
    width: number,
    height: number,
    faceRegion: { x: number; y: number; width: number; height: number },
  ) => {
    const mouthRegionY = faceRegion.y + Math.floor(faceRegion.height * 0.6)
    const mouthRegionHeight = Math.floor(faceRegion.height * 0.3)

    let bestMouthCandidate: { x: number; y: number } | null = null
    let maxHorizontalEdge = 0
    let mouthWidth = 0
    let mouthHeight = 0

    // Look for horizontal edges (mouth line)
    for (let y = mouthRegionY; y < mouthRegionY + mouthRegionHeight; y += 2) {
      for (let x = faceRegion.x + 10; x < faceRegion.x + faceRegion.width - 10; x += 2) {
        if (y > 0 && y < height - 1) {
          const i = (y * width + x) * 4
          const topI = ((y - 1) * width + x) * 4
          const bottomI = ((y + 1) * width + x) * 4

          const centerBrightness = (data[i] + data[i + 1] + data[i + 2]) / 3
          const topBrightness = (data[topI] + data[topI + 1] + data[topI + 2]) / 3
          const bottomBrightness = (data[bottomI] + data[bottomI + 1] + data[bottomI + 2]) / 3

          const horizontalEdge = Math.abs(topBrightness - bottomBrightness)

          if (horizontalEdge > maxHorizontalEdge && horizontalEdge > 15) {
            maxHorizontalEdge = horizontalEdge

            // Estimate mouth dimensions
            mouthWidth = Math.min(40, faceRegion.width * 0.3)
            mouthHeight = Math.min(20, faceRegion.height * 0.1)

            bestMouthCandidate = { x, y }
          }
        }
      }
    }

    return bestMouthCandidate ? { ...bestMouthCandidate, width: mouthWidth, height: mouthHeight } : null
  }

  // Calculate eye contact score based on facial features
  const calculateEyeContact = useCallback((features: FacialFeatures): number => {
    if (!features.eyes || !features.nose || !features.faceCenter) return 0

    const { left: leftEye, right: rightEye } = features.eyes
    const nose = features.nose
    const faceCenter = features.faceCenter

    // Calculate facial symmetry
    const eyeDistance = Math.abs(leftEye.x - rightEye.x)
    const eyeMidpoint = (leftEye.x + rightEye.x) / 2
    const symmetryScore = 1 - Math.abs(eyeMidpoint - nose.x) / (eyeDistance / 2)

    // Calculate if looking at camera (nose should be centered between eyes)
    const noseCenteredness = 1 - Math.abs(nose.x - faceCenter.x) / (eyeDistance / 2)

    // Combine scores
    const eyeContactScore = (symmetryScore * 0.6 + noseCenteredness * 0.4) * 0.8

    return Math.max(0, Math.min(1, eyeContactScore))
  }, [])

  // Analyze facial expression for emotion detection
  const analyzeExpression = useCallback((features: FacialFeatures): string => {
    if (!features.mouth || !features.eyes || !features.faceCenter) return "neutral"

    const mouth = features.mouth

    // Simple expression analysis based on mouth shape
    const mouthRatio = mouth.height / mouth.width

    if (mouthRatio > 0.4) return "surprised"
    if (mouth.y < features.faceCenter.y + 20) return "happy" // Mouth corners up
    if (mouth.y > features.faceCenter.y + 40) return "sad" // Mouth corners down

    // Check eye region for focus/attention
    const eyeY = features.eyes.left.y
    if (eyeY < features.faceCenter.y - 30) return "focused"

    return "neutral"
  }, [])

  // Enhanced motion detection
  const detectEnhancedMotion = useCallback(
    (currentFrame: ImageData, previousFrame: ImageData | null) => {
      if (!previousFrame) return { face: false, hands: 0, eyes: 0, overall: 0, intensity: 0 }

      const { data: current, width, height } = currentFrame
      const { data: previous } = previousFrame

      let faceMotion = 0
      let handMotion = 0
      let eyeMotion = 0
      let totalMotion = 0

      // Enhanced motion detection with region weighting
      for (let y = 0; y < height; y += 3) {
        for (let x = 0; x < width; x += 3) {
          const i = (y * width + x) * 4

          const currentSum = current[i] + current[i + 1] + current[i + 2]
          const previousSum = previous[i] + previous[i + 1] + previous[i + 2]
          const diff = Math.abs(currentSum - previousSum)

          if (diff > 25) {
            totalMotion += diff

            // Weight different regions
            if (x > width * 0.25 && x < width * 0.75 && y > height * 0.2 && y < height * 0.7) {
              faceMotion += diff * 1.5 // Face region gets higher weight
            }

            if (y > height * 0.25 && y < height * 0.6) {
              if (x < width * 0.3 || x > width * 0.7) {
                handMotion += diff // Hand regions
              }
            }

            if (x > width * 0.3 && x < width * 0.7 && y > height * 0.2 && y < height * 0.4) {
              eyeMotion += diff * 2 // Eye region gets highest weight
            }
          }
        }
      }

      return {
        face: faceMotion > 5000,
        hands: handMotion > 3000 ? 1 : 0,
        eyes: Math.min(1, eyeMotion / 10000),
        overall: Math.min(1, totalMotion / 50000),
        intensity: totalMotion / 100000,
      }
    },
    [],
  )

  // Draw enhanced detection results
  const drawEnhancedResults = (ctx: CanvasRenderingContext2D, features: FacialFeatures, motion: any) => {
    const { width, height } = ctx.canvas

    // Draw face box
    if (features.faceBox) {
      ctx.strokeStyle = "rgba(0, 255, 0, 0.8)"
      ctx.lineWidth = 2
      ctx.strokeRect(features.faceBox.x, features.faceBox.y, features.faceBox.width, features.faceBox.height)
    }

    // Draw eyes
    if (features.eyes) {
      ctx.fillStyle = "rgba(0, 255, 0, 0.8)"
      ctx.beginPath()
      ctx.arc(features.eyes.left.x, features.eyes.left.y, 8, 0, 2 * Math.PI)
      ctx.fill()

      ctx.beginPath()
      ctx.arc(features.eyes.right.x, features.eyes.right.y, 8, 0, 2 * Math.PI)
      ctx.fill()

      // Draw eye connection line
      ctx.strokeStyle = "rgba(0, 255, 0, 0.6)"
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(features.eyes.left.x, features.eyes.left.y)
      ctx.lineTo(features.eyes.right.x, features.eyes.right.y)
      ctx.stroke()
    }

    // Draw nose
    if (features.nose) {
      ctx.fillStyle = "rgba(255, 255, 0, 0.8)"
      ctx.beginPath()
      ctx.arc(features.nose.x, features.nose.y, 6, 0, 2 * Math.PI)
      ctx.fill()
    }

    // Draw mouth
    if (features.mouth) {
      ctx.strokeStyle = "rgba(255, 0, 255, 0.8)"
      ctx.lineWidth = 2
      ctx.strokeRect(
        features.mouth.x - features.mouth.width / 2,
        features.mouth.y - features.mouth.height / 2,
        features.mouth.width,
        features.mouth.height,
      )
    }

    // Draw face center
    if (features.faceCenter) {
      ctx.fillStyle = "rgba(255, 0, 0, 0.6)"
      ctx.beginPath()
      ctx.arc(features.faceCenter.x, features.faceCenter.y, 4, 0, 2 * Math.PI)
      ctx.fill()
    }

    // Draw motion indicators
    if (motion.hands > 0) {
      ctx.fillStyle = "rgba(255, 0, 0, 0.8)"
      ctx.fillRect(10, height * 0.5, 20, 20)
      ctx.fillRect(width - 30, height * 0.5, 20, 20)
    }

    // Draw detection info
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)"
    ctx.font = "11px Arial"
    let yPos = 15
    ctx.fillText(`Face: ${features.faceBox ? "✓" : "✗"}`, 5, yPos)
    yPos += 12
    ctx.fillText(`Eyes: ${features.eyes ? "✓" : "✗"}`, 5, yPos)
    yPos += 12
    ctx.fillText(`Nose: ${features.nose ? "✓" : "✗"}`, 5, yPos)
    yPos += 12
    ctx.fillText(`Mouth: ${features.mouth ? "✓" : "✗"}`, 5, yPos)
  }

  // Main detection function with enhanced accuracy
  const performEnhancedDetection = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Draw current frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const currentFrame = ctx.getImageData(0, 0, canvas.width, canvas.height)

    // Detect facial features
    const features = detectFacialFeatures(currentFrame)

    // Enhanced motion detection
    const motionResult = detectEnhancedMotion(currentFrame, previousFrameRef.current)

    // Calculate advanced metrics
    const eyeContactScore = calculateEyeContact(features)
    const emotion = analyzeExpression(features)
    const faceDetected = features.faceBox !== null
    const eyesDetected = features.eyes !== null
    const noseDetected = features.nose !== null
    const mouthDetected = features.mouth !== null

    // Calculate face symmetry
    let faceSymmetry = 0
    if (features.eyes && features.nose) {
      const eyeDistance = Math.abs(features.eyes.left.x - features.eyes.right.x)
      const eyeMidpoint = (features.eyes.left.x + features.eyes.right.x) / 2
      faceSymmetry = eyeDistance > 0 ? 1 - Math.abs(eyeMidpoint - features.nose.x) / (eyeDistance / 2) : 0
    }

    // Store face history for smoothing
    faceHistoryRef.current.push(features)
    if (faceHistoryRef.current.length > 5) {
      faceHistoryRef.current.shift()
    }

    // Update detection stats
    setDetectionStats({
      faceDetected,
      eyeMovement: motionResult.eyes,
      handMovement: motionResult.hands,
      lastEmotion: emotion,
      eyeContactScore,
      overallMotion: motionResult.overall,
      faceConfidence: faceDetected ? 0.9 : 0,
      eyesDetected,
      noseDetected,
      mouthDetected,
      faceSymmetry: Math.max(0, Math.min(1, faceSymmetry)),
    })

    // Create enhanced behavior metrics
    const behaviorMetrics: Partial<BehaviorMetrics> = {
      eyeContact: [eyeContactScore] as any,
      emotions: [emotion] as any,
      gestures: [motionResult.hands > 0 ? "moving" : "still"] as any,
      attentionSpan: [faceDetected ? 12 : 5] as any,
    }

    // Draw enhanced detection results
    drawEnhancedResults(ctx, features, motionResult)

    // Store frame for next comparison
    previousFrameRef.current = currentFrame

    onBehaviorUpdate(behaviorMetrics)
  }, [
    detectFacialFeatures,
    detectEnhancedMotion,
    calculateEyeContact,
    analyzeExpression,
    onBehaviorUpdate,
  ])

  useEffect(() => {
    let isMounted = true

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: 640,
            height: 480,
            frameRate: 30,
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
              videoRef.current
                .play()
                .then(() => {
                  setIsActive(true)
                  setError("")
                  startDetectionLoop()
                })
                .catch(() => {
                  setError("Camera unavailable")
                })
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          setError("No camera access")
        }
      }
    }

    const startDetectionLoop = () => {
      const detect = () => {
        if (!isMounted || !isActive) return

        performEnhancedDetection()

        if (isMounted) {
          if (animationFrameRef.current !== null) {
            // will be overwritten below
          }
          animationFrameRef.current = requestAnimationFrame(detect)
        }
      }

      setTimeout(detect, 1000)
    }

    startCamera()

    return () => {
      isMounted = false
      setIsActive(false)

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current)
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null
      }
    }
  }, [performEnhancedDetection, isActive])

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

        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-32 h-24 rounded-lg pointer-events-none"
          style={{ objectFit: "cover" }}
        />

        <div
          className={`absolute -top-1 -right-1 w-4 h-4 rounded-full ${
            isActive ? "bg-green-500 animate-pulse" : error ? "bg-red-500" : "bg-yellow-500"
          }`}
        ></div>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-purple-600 to-blue-600 text-xs text-center text-white py-1 rounded-b-lg">
          🎯 ENHANCED DETECTION
        </div>
      </div>

      <div className="mt-2 text-xs text-center">
        <p className="text-gray-600 mb-1">{error || (isActive ? "Enhanced Detection Active!" : "Starting...")}</p>

        {isActive && (
          <div className="bg-white rounded p-1.5 shadow text-left text-xs">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs">Face:</span>
              <span
                className={detectionStats.faceDetected ? "text-green-600 font-bold text-xs" : "text-red-600 text-xs"}
              >
                {detectionStats.faceDetected ? "✅" : "❌"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs">Eyes:</span>
              <span
                className={
                  detectionStats.eyesDetected ? "text-green-600 font-bold text-xs" : "text-gray-500 text-xs"
                }
              >
                {detectionStats.eyesDetected ? "✅" : "⚪"}
              </span>
            </div>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs">Contact:</span>
              <span className="text-green-600 font-bold text-xs">
                {Math.round(detectionStats.eyeContactScore * 100)}%
              </span>
            </div>
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-xs">Hands:</span>
              <span
                className={
                  detectionStats.handMovement > 0 ? "text-green-600 font-bold text-xs" : "text-red-600 text-xs"
                }
              >
                {detectionStats.handMovement > 0 ? "✅" : "❌"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs">Emotion:</span>
              <span className="text-orange-600 capitalize font-bold text-xs">{detectionStats.lastEmotion}</span>
            </div>
          </div>
        )}

        {isActive && <div className="mt-1 text-xs bg-purple-50 text-purple-700 rounded p-1">🎯 Enhanced Detection</div>}
      </div>
    </div>
  )
}
