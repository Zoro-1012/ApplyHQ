import { auth } from "@server/auth/config"
import { redirect } from "next/navigation"

export async function requireUser() {
  const session = await auth()

  if (!session?.user?.email) {
    redirect("/auth/signin")
  }

  return session
}
