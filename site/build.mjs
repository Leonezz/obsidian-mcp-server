import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
const base='https://blog.zhuwenq.cc/obsidian-mcp-server/'
const repo='https://github.com/Leonezz/obsidian-mcp-server'
const install='https://community.obsidian.md/plugins/mcp-server'
const pages=[
['','Obsidian MCP Server | Connect Claude Code, Cursor and more','Read the current note, search a vault and update daily notes from your AI client. Run an MCP server inside Obsidian Desktop.',`
<section><div><small>OBSIDIAN DESKTOP &nbsp; / &nbsp; MIT LICENSE</small>
<h1>Bring your notes<br>into <em>the chat.</em></h1>
<p>MCP Server connects Claude Code, Cursor and other AI clients to Obsidian. Ask about the note you’re reading, find related ideas or add a task to your daily note.</p>
<a class="cta" href="${install}">Install in Obsidian ↗</a> <a href="getting-started/">Quick start →</a></div>
<aside><small>EXAMPLE &nbsp; / &nbsp; MEETING NOTES</small>
<div class="paper"><strong>Weekly review</strong><p>We chose the print edition. Maya will send the proofs by Friday. The cover is still open.</p></div>
<div class="question">What’s due this week?</div>
<div class="reply"><code>✓ &nbsp; get_active_file</code><p>Maya needs to send the proofs by Friday.</p></div></aside></section>
<h2>Connect your client</h2>
${[['Claude Code','claude-code/'],['Cursor',repo+'#cursor'],['Claude Desktop',repo+'#claude-desktop'],['Windsurf',repo+'#windsurf'],['OpenClaw',repo+'#openclaw']].map(([n,u])=>`<a class="row" href="${u}">${n} <span>↗</span></a>`).join('')}
<h2>Try it with a sample vault</h2>
<p><code>search_content</code> &nbsp; “Find notes that mention the print edition. Show the matching lines and filenames.”</p>
<p><code>append_daily_note</code> &nbsp; “Draft a reminder to check the proofs. Wait for my approval before adding it to today’s note.”</p>
<a href="${repo}#available-tools">Browse all tools →</a>`],
['getting-started/','Set up MCP Server in Obsidian','Install the desktop plugin and verify a read-only request from your AI client.',`
<h2>1. Enable the plugin</h2><p>Open <a href="${install}">MCP Server in Community Plugins</a> on desktop. Choose Install, then Enable. Check the plugin ID <code>mcp-server</code> and repository <a href="${repo}">Leonezz/obsidian-mcp-server</a> if several results look similar. Keep the vault open.</p>
<h2>2. Choose what to share</h2><p>Start with a test vault. In the plugin settings, keep authentication on and review excluded paths and tags. A local connection still lets your AI client send retrieved text to its model provider.</p>
<h2>3. Add a Streamable HTTP connection</h2><pre>http://localhost:27123/mcp</pre>
<p>Match the port to your settings. Set the Authorization header to <code>Bearer YOUR_TOKEN</code>, replacing the placeholder only on your device. Follow the <a href="../claude-code/">Claude Code walkthrough</a> or <a href="${repo}#usage-with-mcp-clients">other client instructions</a>.</p>
<h2>4. Check the result</h2><p>Open a sample note containing “Proofs due Friday.” Ask your client to use <code>get_active_file</code> to identify the deadline without editing anything. Confirm the tool ran and the answer says Friday.</p>`],
['claude-code/','How to connect Claude Code to Obsidian','Use the local Streamable HTTP endpoint to read the active note from Claude Code.',`
<p><a href="../getting-started/">Enable MCP Server</a> in Obsidian Desktop and keep it open. The plugin hosts the server, so Claude Code can connect directly.</p>
<h2>Register the server</h2><p>In Bash or Zsh, run these lines in your project directory. Enter your plugin token at the hidden prompt. The command uses the default port. Adjust it if needed.</p>
<pre>printf 'Obsidian token: '
read -rs OBSIDIAN_TOKEN
printf '\\n'
claude mcp add --transport http obsidian http://localhost:27123/mcp --header "Authorization: Bearer $OBSIDIAN_TOKEN"
unset OBSIDIAN_TOKEN</pre>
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
const schema={'@context':'https://schema.org','@type':'SoftwareApplication',name:'MCP Server',url:base,applicationCategory:'DeveloperApplication',operatingSystem:'Windows, macOS, Linux',downloadUrl:install,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}
mkdirSync('public',{recursive:true})
copyFileSync('site/style.css','public/style.css')
for(const [path,title,desc,body] of pages){
 const root=path?'../':'./'
 mkdirSync('public/'+path,{recursive:true})
 writeFileSync('public/'+path+'index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${base+path}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${base+path}">
<link rel="stylesheet" href="${root}style.css">${path?'':'<script type="application/ld+json">'+JSON.stringify(schema)+'</script>'}</head>
<body><header><a class="brand" href="${root}"><b>◈</b> Obsidian MCP Server</a><nav><a href="${root}getting-started/">Setup</a><a href="${root}claude-code/">Claude Code</a><a href="${root}faq/">FAQ</a><a href="${root}troubleshooting/">Troubleshooting</a></nav></header>
<main>${path?'<article><small>OBSIDIAN MCP SERVER / GUIDE</small><h1>'+title+'</h1>'+body+'</article>':body}</main>
<footer><a href="${repo}">GitHub ↗</a><a href="${repo}/issues/63">Share feedback ↗</a><a href="${root}sitemap.xml">Sitemap</a></footer></body></html>`)
}
writeFileSync('public/sitemap.xml','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([p])=>'<url><loc>'+base+p+'</loc></url>').join('')+'</urlset>')
writeFileSync('public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
