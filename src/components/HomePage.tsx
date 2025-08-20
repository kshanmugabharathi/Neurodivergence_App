"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import type { User } from "@/types"

interface HomePageProps {
  user: User
  onStartSession: () => void
  onLogout: () => void
}

export default function HomePage({ user, onStartSession, onLogout }: HomePageProps) {
  const [showWelcome, setShowWelcome] = useState(true)

  useEffect(() => {
    // Welcome message with voice (guard against double-speak)
    const where = user.place && user.place.length > 0 ? ` from ${user.place}` : ""
    const welcomeMessage = `Welcome ${user.name}${where}! I'm so excited to play some fun games with you today!`

    if ("speechSynthesis" in window) {
      try { speechSynthesis.cancel() } catch {}
      const utterance = new SpeechSynthesisUtterance(welcomeMessage)
      utterance.rate = 0.9
      utterance.pitch = 1.2
      utterance.volume = 0.8
      speechSynthesis.speak(utterance)
    }

    // Hide welcome animation after 3 seconds
    const timer = setTimeout(() => setShowWelcome(false), 3000)
    return () => clearTimeout(timer)
  }, [user.name, user.place])

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background with floating elements and corner cartoons */}
      <div className="absolute inset-0">
        <div className="absolute top-10 left-10 w-20 h-20 bg-yellow-300 rounded-full animate-bounce opacity-70"></div>
        <div className="absolute top-32 right-20 w-16 h-16 bg-pink-300 rounded-full animate-pulse opacity-70"></div>
        <div
          className="absolute bottom-20 left-32 w-24 h-24 bg-blue-300 rounded-full animate-bounce opacity-70"
          style={{ animationDelay: "1s" }}
        ></div>
        <div
          className="absolute bottom-40 right-10 w-12 h-12 bg-green-300 rounded-full animate-pulse opacity-70"
          style={{ animationDelay: "2s" }}
        ></div>

        {/* Big Left corner dancing cartoon */}
        <div className="absolute bottom-8 left-8 text-8xl select-none" style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.3))" }}>
          <div className="animate-[dance_1.5s_ease-in-out_infinite]">🕺</div>
        </div>

        {/* Big Right corner dancing cartoon */}
        <div className="absolute bottom-8 right-8 text-8xl select-none" style={{ filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.3))" }}>
          <div className="animate-[dance2_1.5s_ease-in-out_infinite]">💃</div>
        </div>

        {/* Additional floating dancing elements */}
        <div className="absolute top-1/4 left-1/4 text-6xl select-none animate-[float_3s_ease-in-out_infinite]">🎮</div>
        <div className="absolute top-1/3 right-1/4 text-5xl select-none animate-[float_3s_ease-in-out_infinite]" style={{ animationDelay: "1s" }}>🎯</div>
        <div className="absolute bottom-1/4 left-1/3 text-6xl select-none animate-[float_3s_ease-in-out_infinite]" style={{ animationDelay: "2s" }}>🧩</div>
        <div className="absolute bottom-1/3 right-1/3 text-5xl select-none animate-[float_3s_ease-in-out_infinite]" style={{ animationDelay: "3s" }}>✨</div>

        <style jsx>{`
          @keyframes dance {
            0%, 100% { 
              transform: translateY(0) rotate(-8deg) scale(1);
              filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3));
            }
            25% { 
              transform: translateY(-15px) rotate(8deg) scale(1.1);
              filter: drop-shadow(0 8px 16px rgba(0,0,0,0.4));
            }
            50% { 
              transform: translateY(-25px) rotate(0deg) scale(1.05);
              filter: drop-shadow(0 12px 24px rgba(0,0,0,0.5));
            }
            75% { 
              transform: translateY(-15px) rotate(-8deg) scale(1.1);
              filter: drop-shadow(0 8px 16px rgba(0,0,0,0.4));
            }
          }
          @keyframes dance2 {
            0%, 100% { 
              transform: translateY(0) rotate(8deg) scale(1);
              filter: drop-shadow(0 4px 8px rgba(0,0,0,0.3));
            }
            25% { 
              transform: translateY(-15px) rotate(-8deg) scale(1.1);
              filter: drop-shadow(0 8px 16px rgba(0,0,0,0.4));
            }
            50% { 
              transform: translateY(-25px) rotate(0deg) scale(1.05);
              filter: drop-shadow(0 12px 24px rgba(0,0,0,0.5));
            }
            75% { 
              transform: translateY(-15px) rotate(8deg) scale(1.1);
              filter: drop-shadow(0 8px 16px rgba(0,0,0,0.4));
            }
          }
          @keyframes float {
            0%, 100% { 
              transform: translateY(0px) rotate(0deg) scale(1);
              opacity: 0.8;
            }
            25% { 
              transform: translateY(-10px) rotate(2deg) scale(1.05);
              opacity: 1;
            }
            50% { 
              transform: translateY(-20px) rotate(0deg) scale(1);
              opacity: 0.9;
            }
            75% { 
              transform: translateY(-10px) rotate(-2deg) scale(1.05);
              opacity: 1;
            }
          }
        `}</style>
      </div>

      {/* Header */}
      <header className="relative z-10 p-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center">
            <span className="text-xl">🧠</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-800">NeuroPredictor</h1>
        </div>
        <Button onClick={onLogout} variant="outline" className="text-gray-600 hover:text-gray-800 bg-transparent">
          Logout
        </Button>
      </header>

      {/* Main Content */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-[80vh] p-8">
        {showWelcome ? (
          <div className="text-center animate-pulse">
            <div className="text-8xl mb-4 animate-bounce">👋</div>
            <h2 className="text-4xl font-bold text-gray-800 mb-2">Welcome {user.name}!</h2>
            <p className="text-xl text-gray-600">Getting ready for some fun games...</p>
          </div>
        ) : (
          <div className="text-center max-w-2xl">
            {/* Center welcoming cartoon */}
            <div className="mb-8">
              <div className="w-32 h-32 mx-auto mb-6 relative">
                <div className="w-full h-full bg-gradient-to-br from-yellow-300 to-orange-300 rounded-full flex items-center justify-center text-6xl animate-bounce">🤖</div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-pink-400 rounded-full animate-ping"></div>
              </div>
            </div>

            <h2 className="text-4xl font-bold text-gray-800 mb-4 animate-fade-in">Ready for Fun Games?</h2>

            <p className="text-xl text-gray-600 mb-8">
              We'll play some exciting games together! I'll watch how you play and learn about you.
            </p>

            {/* Game Preview Icons */}
            <div className="flex justify-center space-x-6 mb-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-red-200 rounded-full flex items-center justify-center text-2xl mb-2 animate-pulse">
                  🎨
                </div>
                <p className="text-sm text-gray-600">Colors</p>
              </div>
              <div className="text-center">
                <div
                  className="w-16 h-16 bg-blue-200 rounded-full flex items-center justify-center text-2xl mb-2 animate-pulse"
                  style={{ animationDelay: "0.5s" }}
                >
                  👋
                </div>
                <p className="text-sm text-gray-600">Gestures</p>
              </div>
              <div className="text-center">
                <div
                  className="w-16 h-16 bg-green-200 rounded-full flex items-center justify-center text-2xl mb-2 animate-pulse"
                  style={{ animationDelay: "1s" }}
                >
                  🌀
                </div>
                <p className="text-sm text-gray-600">Spinning</p>
              </div>
              <div className="text-center">
                <div
                  className="w-16 h-16 bg-purple-200 rounded-full flex items-center justify-center text-2xl mb-2 animate-pulse"
                  style={{ animationDelay: "1.5s" }}
                >
                  👀
                </div>
                <p className="text-sm text-gray-600">Focus</p>
              </div>
            </div>

            <Button
              onClick={onStartSession}
              className="bg-gradient-to-r from-green-400 to-blue-500 hover:from-green-500 hover:to-blue-600 text-white px-8 py-4 rounded-full text-xl font-bold transform transition-transform hover:scale-105 shadow-lg"
            >
              Start Fun Session! 🎮
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
