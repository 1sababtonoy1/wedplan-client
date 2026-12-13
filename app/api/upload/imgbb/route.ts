import { NextResponse } from "next/server"
import { getDb } from "@/lib/db"
import { getServerSession, isSessionUserBlocked } from "@/lib/subscription-db"

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"])

export async function POST(request: Request) {
  try {
    const session = await getServerSession(request.headers)
    if (session?.user) {
      const db = await getDb()
      if (await isSessionUserBlocked(db, session)) {
        return NextResponse.json(
          { error: "Your account has been blocked by an administrator." },
          { status: 403 }
        )
      }
    }
    const apiKey = (
      process.env.IMGBB_API_KEY ||
      process.env.NEXT_PUBLIC_IMAGEBB_API_KEY ||
      process.env.NEXT_PUBLIC_IMGBB_API_KEY ||
      process.env.IMAGEBB_API_KEY ||
      ""
    ).trim()
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "ImgBB API key is not configured. Please add IMGBB_API_KEY or NEXT_PUBLIC_IMAGEBB_API_KEY to .env.",
        },
        { status: 503 }
      )
    }

    const formData = await request.formData()
    const file = formData.get("image")

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 })
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Unsupported file type. Please upload a PNG, JPG, or WebP image." },
        { status: 400 }
      )
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "Image size exceeds the 5MB limit." },
        { status: 400 }
      )
    }

    const imgbbForm = new FormData()
    imgbbForm.append("image", file)

    const response = await fetch(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      body: imgbbForm,
    })

    const result = await response.json()

    if (!response.ok || !result?.success) {
      return NextResponse.json(
        { error: result?.error?.message || "Failed to upload image to ImgBB." },
        { status: 502 }
      )
    }

    const url = result.data?.display_url || result.data?.url
    return NextResponse.json({ url })
  } catch (error) {
    console.error("ImgBB upload error:", error)
    return NextResponse.json(
      { error: "An unexpected error occurred while uploading the image." },
      { status: 500 }
    )
  }
}
