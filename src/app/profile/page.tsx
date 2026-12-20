"use client"
import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(data => {
      if (!data.user) router.push("/login")
      else setUser(data.user)
    })
  }, [])

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/")
  }

  if (!user) return <div className="container mx-auto p-6">Loading...</div>

  return (
    <div className="container mx-auto p-4 md:p-6 max-w-2xl space-y-6 pb-20">
      <h1 className="text-2xl font-bold">Profile</h1>
      <Card>
        <CardHeader><CardTitle>User Info</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Name</span><span className="font-medium">{user.name}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span className="font-mono">{user.email}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">User ID</span><span className="font-mono text-xs">{user.userId}</span></div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <Button variant="outline" className="w-full" onClick={logout}>Logout</Button>
          <p className="text-xs text-muted-foreground">Demo mode: Data stored locally or in MongoDB if configured. No real money.</p>
        </CardContent>
      </Card>
    </div>
  )
}
