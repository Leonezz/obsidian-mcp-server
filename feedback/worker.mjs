const origin = 'https://obsidian-mcp.zhuwenq.cc'
const clients = new Set(['claude-code','claude-desktop','cursor','windsurf','codex','antigravity','t3-code','opencode','gemini-cli','vs-code','openclaw','other'])
const headers = {
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
}

export default {
  async fetch(request, env) {
    const respond = status => new Response(null, {status, headers})
    if (new URL(request.url).pathname !== '/feedback') return respond(404)
    if (request.headers.get('Origin') !== origin) return respond(403)
    if (request.method === 'OPTIONS') return respond(204)
    if (request.method !== 'POST') return respond(405)
    if (request.headers.get('Content-Type') !== 'application/json') return respond(415)
    const length = Number(request.headers.get('Content-Length'))
    if (!length || length > 8192) return respond(413)
    const key = request.headers.get('CF-Connecting-IP') || 'unknown'
    if (!(await env.LIMIT.limit({key})).success) return respond(429)
    const data = await request.json().catch(() => null)
    if (!data || !clients.has(data.client) || !['yes','partly','no'].includes(data.result)
        || typeof data.note !== 'string' || data.note.length > 600 || data.website) return respond(400)
    const answer = {client:data.client, result:data.result, note:data.note.trim()}
    const day = new Date().toISOString().slice(0,10)
    await env.ANSWERS.put(day + '/' + crypto.randomUUID(), JSON.stringify(answer), {expirationTtl:90*86400})
    return respond(201)
  }
}
