"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { User } from "@/types"
import { userApi } from "@/lib/api"

interface LoginPageProps {
  onLogin: (user: User) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [name, setName] = useState("")
  const [age, setAge] = useState<number>(5)
  const [place, setPlace] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    
    if (!name.trim() || !place.trim()) {
      setError("Please fill in all required fields")
      return
    }

    setIsLoading(true)

    try {
      // Create or find user in database
      const response = await userApi.createUser({
        name: name.trim(),
        age,
        place: place.trim()
      })

      if (response.success && response.data) {
        const dbUser = response.data.user
        
        // Create user object for frontend
        const user: User = {
          name: dbUser.name,
          age: dbUser.age,
          place: dbUser.place,
          id: dbUser._id || dbUser.id || Date.now().toString(),
        }

        // Save to localStorage for persistence
        localStorage.setItem("neuro-user", JSON.stringify(user))
        
        // Show success message
        if (response.data.isNewUser) {
          console.log("✅ New user created:", user.name)
        } else {
          console.log("✅ Welcome back:", user.name)
        }

        onLogin(user)
      } else {
        setError(response.error || "Failed to create user")
      }
    } catch (err) {
      console.error("Login error:", err)
      setError("Failed to connect to server. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white/90 backdrop-blur-sm">
        <CardHeader className="text-center pb-2">
          <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center">
            <span className="text-3xl">🧠</span>
          </div>
          <CardTitle className="text-2xl font-bold text-gray-800">NeuroPredictor</CardTitle>
          <p className="text-gray-600 text-sm">Early Screening for Neurodivergence</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Child's Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Enter child's name"
                required
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Place *</label>
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="City/Town"
                required
                disabled={isLoading}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Age</label>
              <select
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                disabled={isLoading}
              >
                {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((ageOption) => (
                  <option key={ageOption} value={ageOption}>
                    {ageOption} years old
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white py-3 rounded-lg font-semibold text-lg disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Connecting...
                </div>
              ) : (
                "Start Journey 🚀"
              )}
            </Button>

            <div className="text-center text-xs text-gray-500 mt-4">
              <p>📊 Data will be stored securely in our database</p>
              <p>🔒 Your privacy is protected</p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
