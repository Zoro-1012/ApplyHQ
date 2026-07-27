"use server"

import { signIn, signOut } from "@/auth"

export async function signOutAction() {
  await signOut({ redirectTo: "/" })
}

export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/" })
}

export async function signInWithMicrosoft() {
  await signIn("azure-ad", { redirectTo: "/" })
}
