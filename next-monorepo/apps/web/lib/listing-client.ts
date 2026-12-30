// Returns an error code, or an empty string when the action succeeded.
export async function submit(user: string, data: Record<string, unknown>) {
  try {
    const response = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-account": user },
      body: JSON.stringify(data),
    })
    if (response.ok) return ""
    return (await response.json()).error || "failed"
  } catch {
    return "failed"
  }
}
