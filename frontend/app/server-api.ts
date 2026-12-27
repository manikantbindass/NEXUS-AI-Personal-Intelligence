// Imported only by the server component and the Vercel route handler.
export function upstream() {
  const host = process.env.NEXUS_API_HOST;
  const gateway = process.env.NEXUS_GATEWAY_KEY;
  if (!host || !/^[a-z0-9-]+\.vercel\.app$/.test(host) || !gateway || gateway.length < 32)
    throw new Error("API gateway unavailable");
  return { base: "https://" + host, gateway };
}
