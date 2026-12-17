import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
const base='https://obsidian-mcp.zhuwenq.cc/'
const repo='https://github.com/Leonezz/obsidian-mcp-server'
const install='https://community.obsidian.md/plugins/mcp-server'
const url='http://localhost:27123/mcp'
const headers={Authorization:'Bearer YOUR_TOKEN'}
const http=(key)=>({mcpServers:{obsidian:{[key]:url,headers}}})
const clients=[
 ['Claude Code','claude-code','Run this in Bash or Zsh from your project directory. Paste your token at the hidden prompt, then run <code>claude mcp list</code>.',`printf 'Obsidian token: '
read -rs OBSIDIAN_TOKEN
printf '\\n'
claude mcp add --transport http obsidian ${url} --header "Authorization: Bearer $OBSIDIAN_TOKEN"
unset OBSIDIAN_TOKEN`,'https://code.claude.com/docs/en/mcp'],
 ['Antigravity','antigravity','In the IDE agent panel, choose … → MCP Servers. Open the raw MCP configuration (<code>mcp_config.json</code>), merge this entry and refresh the server list.',http('serverUrl'),'https://antigravity.google/docs/cli/mcp/'],
 ['T3 Code','t3-code','Choose the environment running on the same computer as Obsidian. In Settings → Tools, check for an existing Obsidian connection first. Otherwise add an HTTP server with the fields below. Mark the header value as Secret and start a new agent session.',`Name: obsidian
URL: ${url}
Header name: Authorization
Secret value: Bearer YOUR_TOKEN`,'https://t3.codes/docs/tools'],
 ['OpenCode','opencode','Set OBSIDIAN_MCP_TOKEN to the raw token in your local environment before starting OpenCode. Run this command in Bash or Zsh, then check <code>opencode mcp list</code>. Keep the single quotes so OpenCode resolves the variable.',`opencode mcp add obsidian --url ${url} --header 'Authorization=Bearer {env:OBSIDIAN_MCP_TOKEN}'`,'https://opencode.ai/docs/mcp-servers/'],
 ['Codex','codex','Set OBSIDIAN_MCP_TOKEN to the raw token in the environment that launches Codex. Add this table once to <code>~/.codex/config.toml</code>. Restart Codex and check <code>/mcp</code> in the CLI.',`[mcp_servers.obsidian]
url = "${url}"
bearer_token_env_var = "OBSIDIAN_MCP_TOKEN"`,'https://developers.openai.com/codex/mcp/'],
 ['Cursor','cursor','Merge this into your user file <code>~/.cursor/mcp.json</code>. Check the Obsidian tools in Cursor Settings → Tools &amp; MCP.',http('url'),'https://cursor.com/docs/context/mcp'],
 ['Windsurf','windsurf','Merge this into <code>~/.codeium/windsurf/mcp_config.json</code>. Refresh the MCP server list in Cascade.',http('serverUrl'),'https://docs.windsurf.com/windsurf/cascade/mcp'],
 ['Gemini CLI','gemini-cli','Merge into <code>~/.gemini/settings.json</code>. Start a new session and run <code>/mcp list</code>.',http('httpUrl'),'https://geminicli.com/docs/reference/configuration/'],
 ['VS Code','vs-code','Run MCP: Open User Configuration from the Command Palette. Merge into the user mcp.json, start the server and check the tools in Copilot Chat.',{servers:{obsidian:{type:'http',url,headers}}},'https://code.visualstudio.com/docs/copilot/customization/mcp-servers'],
 ['Claude Desktop','claude-desktop','For the local stdio bridge, install Node.js with npx. In Settings → Developer → Edit Config, merge this into claude_desktop_config.json. Review the mcp-remote package before running it. Quit and reopen Claude Desktop.',{mcpServers:{obsidian:{command:'npx',args:['mcp-remote',url,'--header','Authorization:Bearer YOUR_TOKEN']}}},'https://www.npmjs.com/package/mcp-remote'],
 ['OpenClaw','openclaw','Use the bundled skill with curl and jq. From the repository root, copy it into the default workspace if the destination is unused. Set OBSIDIAN_MCP_TOKEN in the OpenClaw environment and start a fresh session. For a custom port set OBSIDIAN_MCP_PORT.',`mkdir -p ~/.openclaw/workspace/skills
cp -R openclaw-skill ~/.openclaw/workspace/skills/obsidian-mcp`,repo+'/tree/master/openclaw-skill']
]
function promptFor(name,slug){
 return `<div class="prompt"><small>PASTE INTO YOUR AGENT</small><p>Help me connect ${name} to the Obsidian Desktop plugin MCP Server (mcp-server) using ${base+slug}/, preserve existing settings, let me enter my token privately and verify get_active_file on a sample note without writing anything.</p><button type="button">Copy agent prompt</button></div>`
}
function guide([name,slug,steps,config,source]){
 const snippet=typeof config==='string'?config:JSON.stringify(config,null,2)
 return `${promptFor(name,slug)}<p>${steps}</p><pre>${snippet}</pre><button type="button">Copy setup</button> &nbsp; <a href="${source}">Reference ↗</a><p>Reconnect and ask ${name} to use <code>get_active_file</code> on an open sample note. Verify the tool ran and returned the correct title.</p>`
}
const prep=`<p>Enable <a href="${install}">MCP Server</a> in Obsidian Desktop and keep it open on the same machine. Adjust port 27123 if needed. Merge settings without replacing other servers. Replace YOUR_TOKEN locally only. Keep credentials out of chats and Git.</p>`
const pages=[
['','Obsidian MCP Server | Connect Claude Code, Cursor and more','Read the current note, search a vault and update daily notes from your AI client. Run an MCP server inside Obsidian Desktop.',`
<section><div><small>OBSIDIAN DESKTOP &nbsp; / &nbsp; MIT LICENSE</small>
<h1>Bring your notes<br>into <em>the chat.</em></h1>
<p>MCP Server connects Claude Code, Cursor and other AI clients to Obsidian. Ask about the note you’re reading, find related ideas or add a task to your daily note.</p>
<a class="cta" href="${install}">Install in Obsidian ↗</a> <a href="#clients">Choose your agent ↓</a></div>
<aside><small>EXAMPLE &nbsp; / &nbsp; MEETING NOTES</small>
<div class="paper"><strong>Weekly review</strong><p>We chose the print edition. Maya will send the proofs by Friday. The cover is still open.</p></div>
<div class="question">What’s due this week?</div>
<div class="reply"><code>✓ &nbsp; get_active_file</code><p>Maya needs to send the proofs by Friday.</p></div></aside></section>
<h2 id="clients">Connect your client</h2><a href="getting-started/">New to MCP? Start here →</a>
${prep}
${clients.map((client,i)=>`<details name="client" ${i===0?'open':''}><summary>${client[0]}</summary>${guide(client)}<a href="${client[1]}/">Full ${client[0]} guide →</a></details>`).join('')}
<h2>Try it with a sample vault</h2>
<p><code>search_content</code> &nbsp; “Find notes that mention the print edition. Show the matching lines and filenames.”</p>
<p><code>append_daily_note</code> &nbsp; “Draft a reminder to check the proofs. Wait for my approval before adding it to today’s note.”</p>
<a href="${repo}#available-tools">Browse all tools →</a>`],
['getting-started/','Set up MCP Server in Obsidian','Install the desktop plugin and verify a read-only request from your AI client.',`
<h2>1. Enable the plugin</h2><p>Open <a href="${install}">MCP Server in Community Plugins</a> on desktop. Choose Install, then Enable. Check the plugin ID <code>mcp-server</code> and repository <a href="${repo}">Leonezz/obsidian-mcp-server</a> if several results look similar. Keep the vault open.</p>
<h2>2. Choose what to share</h2><p>Start with a test vault. In the plugin settings, keep authentication on and review excluded paths and tags. A local connection still lets your AI client send retrieved text to its model provider.</p>
<h2>3. Add a Streamable HTTP connection</h2><pre>http://localhost:27123/mcp</pre>
<p>Match the port to your settings. Set the Authorization header to <code>Bearer YOUR_TOKEN</code>, replacing the placeholder only on your device. Follow the <a href="../claude-code/">Claude Code walkthrough</a> or <a href="../#clients">other client instructions</a>.</p>
<h2>4. Check the result</h2><p>Open a sample note containing “Proofs due Friday.” Ask your client to use <code>get_active_file</code> to identify the deadline without editing anything. Confirm the tool ran and the answer says Friday.</p>`],
['claude-code/','How to connect Claude Code to Obsidian','Use the local Streamable HTTP endpoint to read the active note from Claude Code.',`
${promptFor(clients[0][0],clients[0][1])}<p><a href="../getting-started/">Enable MCP Server</a> in Obsidian Desktop and keep it open. The plugin hosts the server, so Claude Code can connect directly.</p>
<h2>Register the server</h2><p>In Bash or Zsh, run these lines in your project directory. Enter your plugin token at the hidden prompt. The command uses the default port. Adjust it if needed.</p>
<pre>${clients[0][3]}</pre><button type="button">Copy setup</button>
<p>This keeps the literal token out of shell history. Claude Code can store the header in its local configuration. Keep that configuration private.</p>
<h2>Verify the connection</h2><p>Run <code>claude mcp list</code> from the same directory and look for <code>obsidian</code>. Start a fresh Claude Code session with a sample note open.</p>
<blockquote>Use get_active_file to summarize my open note in three bullets. Don’t edit any files.</blockquote>
<p>Check the tool call before relying on the summary. If the connection fails, <a href="../troubleshooting/">check the endpoint and header</a>.</p>`],
['faq/','Obsidian MCP Server FAQ','Answers about desktop support, client requirements, note access and daily notes.',`
<h2>Does Obsidian need to be running?</h2><p>Yes. The server runs inside the desktop app. Keep the vault with the plugin enabled open during the session.</p>
<h2>Do I need Node.js?</h2><p>The plugin itself runs in Obsidian. Clients with native Streamable HTTP support can connect directly. The <a href="${repo}#claude-desktop">Claude Desktop proxy example</a> uses npx and requires Node.js.</p>
<h2>Can Claude read the current note?</h2><p>Yes. Ask it to use <code>get_active_file</code>. This returns the active note’s content and metadata, subject to the plugin’s access rules.</p>
<h2>Can it edit my vault?</h2><p>Yes. Tools include editing, renaming and deleting notes. Test on a copy first and review write requests in your client. Exclude sensitive paths and tags in plugin settings.</p>
<h2>Can I use it on iPad?</h2><p>The plugin runs on desktop only. The default localhost connection is for clients on the same computer.</p>`],
['troubleshooting/','Troubleshoot Obsidian MCP connections','Check refused connections, authorization errors, missing tools and daily note failures.',`
<h2>Connection refused</h2><p>Open the correct desktop vault, confirm MCP Server is enabled and compare its port with the client URL. If localhost resolves to IPv6, try <code>http://127.0.0.1:27123/mcp</code> with your configured port.</p>
<h2>404 or transport error</h2><p>Choose Streamable HTTP and include the final <code>/mcp</code>. A browser visit alone does not test an MCP session.</p>
<h2>Unauthorized</h2><p>Check the Authorization header locally. Use the word <code>Bearer</code>, one space and the current plugin token. Reconnect after updating it.</p>
<h2>Connected but no active note</h2><p>Open a Markdown note in the vault running the server. Test with a sample note outside excluded paths and tags. Check Tool usage statistics before and after the request.</p>
<h2>Daily note creation fails</h2><p>If you use a daily note template with tag exclusions, create today’s note in Obsidian first. Wait for indexing, then retry the append.</p>
<p><a href="${repo}/issues">Report an issue ↗</a> with client and plugin versions. Omit tokens, note contents and private paths.</p>`]]
for(const client of clients.slice(1)){
 const [name,slug]=client
 pages.push([slug+'/','Connect '+name+' to Obsidian','Configure MCP Server for '+name+' and verify access to your active Obsidian note.',prep+guide(client)])
}
const schema={'@context':'https://schema.org','@type':'SoftwareApplication',name:'MCP Server',url:base,applicationCategory:'DeveloperApplication',operatingSystem:'Windows, macOS, Linux',downloadUrl:install,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}
mkdirSync('public',{recursive:true})
copyFileSync('site/style.css','public/style.css')
for(const [path,title,desc,body] of pages){
 const root=path?'../':'./'
 mkdirSync('public/'+path,{recursive:true})
 writeFileSync('public/'+path+'index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${base+path}">
${path?'':'<meta name="google-site-verification" content="JestxvuHQvaaCAan17reXWjuHr2GiyZAx4kqCk-JRWo"><meta name="msvalidate.01" content="9BC5DBF51F013256E2A269B19E2F8B1C">'}
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${base+path}">
<link rel="stylesheet" href="${root}style.css">${path?'':'<script type="application/ld+json">'+JSON.stringify(schema)+'</script>'}</head>
<body><header><a class="brand" href="${root}"><b>◈</b> Obsidian MCP Server</a><nav><a href="${root}getting-started/">Setup</a><a href="${root}#clients">Clients</a><a href="${root}faq/">FAQ</a><a href="${root}troubleshooting/">Troubleshooting</a></nav></header>
<main>${path?'<article><small>OBSIDIAN MCP SERVER / GUIDE</small><h1>'+title+'</h1>'+body+'</article>':body}</main>
<footer><a href="${repo}">GitHub ↗</a><a href="${repo}/issues/63">Share feedback ↗</a><a href="${root}sitemap.xml">Sitemap</a></footer><script>
for(const button of document.querySelectorAll('button')){
 const label=button.textContent
 button.onclick=async()=>{
  const target=button.previousElementSibling
  try{
   await navigator.clipboard.writeText(target.textContent)
   button.textContent='Copied ✓'
  }catch{
   window.getSelection().selectAllChildren(target)
   button.textContent='Selected — copy manually'
  }
  setTimeout(()=>button.textContent=label,2200)
 }
}
</script></body></html>`)
}
writeFileSync('public/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([p])=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>')
writeFileSync('public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
