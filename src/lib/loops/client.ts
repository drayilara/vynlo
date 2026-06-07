export async function updateLoopsContact(
  email: string,
  properties: Record<string, unknown>,
) {
  const res = await fetch('https://app.loops.so/api/v1/contacts/update', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${process.env.LOOPS_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, ...properties }),
  })

  if (!res.ok) {
    throw new Error(`loops update failed: ${res.status} ${await res.text()}`)
  }
}
