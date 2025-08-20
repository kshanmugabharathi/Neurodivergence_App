import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import User from '@/models/User'

export async function POST(request: NextRequest) {
  try {
    await dbConnect()
    
    const body = await request.json()
    const { name, age, place, email } = body

    // Validate required fields
    if (!name || !age || !place) {
      return NextResponse.json(
        { error: 'Name, age, and place are required' },
        { status: 400 }
      )
    }

    // Check if user already exists (by name, place, and age)
    const existingUser = await User.findOne({ name, place, age })
    
    if (existingUser) {
      // Update last login time
      existingUser.lastLogin = new Date()
      await existingUser.save()
      
      return NextResponse.json({
        message: 'User found and login time updated',
        user: existingUser,
        isNewUser: false
      })
    }

    // Create new user
    const newUser = new User({
      name,
      age,
      place,
      email: email || null
    })

    await newUser.save()

    return NextResponse.json({
      message: 'User created successfully',
      user: newUser,
      isNewUser: true
    }, { status: 201 })

  } catch (error) {
    console.error('User creation error:', error)
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect()
    
    const { searchParams } = new URL(request.url)
    const name = searchParams.get('name')
    const place = searchParams.get('place')
    const age = searchParams.get('age')

    let query: any = {}

    if (name) query.name = new RegExp(name, 'i')
    if (place) query.place = new RegExp(place, 'i')
    if (age) query.age = parseInt(age)

    const users = await User.find(query)
      .sort({ lastLogin: -1 })
      .limit(50)

    return NextResponse.json({
      users,
      count: users.length
    })

  } catch (error) {
    console.error('User fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}
