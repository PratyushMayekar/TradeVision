import { SignJWT, jwtVerify } from "jose"

const JWT_SECRET = process.env.AUTH_SECRET || process.env.JWT_SECRET || "dev-secret-change-in-production-please-use-32-chars"
const secret = new TextEncoder().encode(JWT_SECRET)

export interface AppJWTPayload {
  userId: string
  email: string
  name: string
  [key: string]: any
}

export async function signToken(payload: AppJWTPayload, expiresIn = "7d"): Promise<string> {
  return await new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret)
}

export async function verifyToken(token: string): Promise<AppJWTPayload> {
  const { payload } = await jwtVerify(token, secret)
  return payload as unknown as AppJWTPayload
}

export function getAuthSecret(): string {
  return JWT_SECRET
}

// Keep old name for compatibility
export type JWTPayload = AppJWTPayload
