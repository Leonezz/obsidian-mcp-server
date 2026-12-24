import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
const base='https://obsidian-mcp.zhuwenq.cc/'
const repo='https://github.com/Leonezz/obsidian-mcp-server'
const install='https://community.obsidian.md/plugins/mcp-server'
const url='http://127.0.0.1:27123/mcp'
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
const prep=`<p>In Obsidian Desktop, enable <a href="${install}">MCP Server</a> and keep the vault open. Choose <strong>Settings → MCP Server → Copy URL</strong> to get the address for this computer. Match the port in the example to yours. Enter any token privately on your device and keep it out of chats and Git.</p>`
// Each walkthrough starts with the client's existing setup snippet, then shows
// a small read-only task that can be checked against a disposable vault.
const walkthroughs={
 'antigravity': {
  title:'Connect Antigravity to an Obsidian vault',
  description:'Add a local HTTP server in Antigravity and check that the agent can trace links between two sample notes.',
  setup:'Add the entry under the existing <code>mcpServers</code> object. The HTTP address goes in <code>serverUrl</code>. Keep the other server names in the file. Use the URL copied from the desktop vault you want the agent to read.',
  heading:'Find the source of a link',
  sample:'Create <strong>Milestone.md</strong> and <strong>Weekly review.md</strong> in a sample vault. In Weekly review, write <q>Check the [[Milestone]] before Friday.</q> Click the link once to confirm Obsidian opens the target.',
  ask:'Use get_backlinks on Milestone.md and give me the name of the note that points to it. Make no changes.',
  check:'Expect Weekly review.md. If the list is empty, check the link direction and allow Obsidian to finish indexing the two notes. A backlink points from the review to Milestone.',
 },
 't3-code': {
  title:'Set up Obsidian MCP in a T3 Code environment',
  description:'Choose the environment that runs Obsidian, connect its HTTP tool and verify which desktop vault the session can see.',
  setup:'The machine running the tools resolves the local address. A T3 Code window can display sessions from more than one environment. Choose the one that shares a computer with the vault before adding the connection.',
  heading:'Check which vault the session sees',
  sample:'In a temporary vault create a folder named <strong>Fieldbook</strong>. Add one note called <strong>Gate times.md</strong> inside it. Keep a different note focused so you can tell a folder listing from an active-note response.',
  ask:'Use list_folder on Fieldbook/ and return only the Markdown filenames at that level. Do not write anything.',
  check:'Look for Gate times.md in the tool output. If another session sees different files, compare the selected environment and the port shown in each vault. Start a new session after changing a saved tool.',
 },
 'opencode': {
  title:'Use Obsidian notes in OpenCode',
  description:'Register a local Obsidian server for an OpenCode project and check a decision against an exact line in your sample vault.',
  setup:'Run the registration from the project where you want to use the connection. Keep the environment reference intact in the command. When starting OpenCode from a different shell, make sure the same variable is available to that process.',
  heading:'Trace a decision to the original note',
  sample:'Create <strong>Decisions/Images.md</strong> with two lines. Write <q>Use WebP for previews.</q> on the first and <q>Keep TIFF for the archive.</q> on the second.',
  ask:'Use search_content for “TIFF” in Decisions/. Quote the matching line and its note path. Leave the project and vault unchanged.',
  check:'The result should cite the second line of Images.md. If the connection is missing, run <code>opencode mcp list</code> in the project where you added it. For an empty search, confirm that the folder is relative to the vault root.',
 },
 'codex': {
  title:'Connect Codex to Obsidian with a local MCP server',
  description:'Configure Codex with a local HTTP endpoint and test whether a project decision can be read from an Obsidian note.',
  setup:'The TOML entry names the environment variable that holds the plugin token. Put the raw value in your local environment. The setting in the file is the variable name. If you switch between the CLI and desktop app, check which environment each one inherits.',
  heading:'Read a project decision before changing code',
  sample:'In a test vault, create <strong>Decisions/Export.md</strong> with <q>CSV files use a comma. Dates use YYYY-MM-DD.</q> Keep the note outside the code repository. This gives you a check that the answer came from Obsidian.',
  ask:'Call read_note for Decisions/Export.md in Obsidian. Which two conventions does the exporter need to follow? Quote the line. Do not change code or notes.',
  check:'Verify that the tool result names Decisions/Export.md and contains both conventions. If the server is listed but the call fails after a port change, use Copy URL again, update the URL in the existing table and restart the client.',
 },
 'cursor': {
  title:'Read Obsidian project notes from Cursor',
  description:'Configure a user-level Obsidian MCP connection in Cursor and compare a sample requirement with a note outside the workspace.',
  setup:'A user configuration is convenient when several repositories share the same desktop vault. If you already have a project configuration, look for an existing entry named <code>obsidian</code> before adding another. Keep private headers out of shared workspace files.',
  heading:'Compare a requirement with the open note',
  sample:'Open <strong>Checkout.md</strong> in Obsidian. Write <q>Allow guest checkout. Email is optional.</q> Keep the example note outside the open Cursor workspace.',
  ask:'Use the Obsidian get_active_file tool. Does a form that requires an email satisfy this note? Quote the requirement and suggest one test. Do not edit files.',
  check:'The answer should identify the required field as a mismatch. Switch to another Markdown note and repeat the call. If the result still names Checkout.md, check that the right vault is active and inspect the new tool result.',
 },
 'windsurf': {
  title:'Look up Obsidian decisions in Windsurf Cascade',
  description:'Add the local MCP connection for Cascade, then distinguish approved and draft notes with a metadata search.',
  setup:'In the existing server map, preserve the other entries when you add <code>obsidian</code>. Use the <code>serverUrl</code> field for the HTTP address. Check that Cascade lists the plugin tools after refreshing.',
  heading:'Separate approved work from drafts',
  sample:'Make two notes in a test vault. In the Properties panel give <strong>Launch.md</strong> a text property named <code>status</code> with value <code>approved</code>. Give <strong>Sketch.md</strong> the value <code>draft</code>.',
  ask:'Call search_notes with a frontmatter filter for status equal to approved. Show the matching note path only. Keep both notes unchanged.',
  check:'Expect Launch.md. If Sketch.md also appears, check the tool arguments for the frontmatter filter. Text in a note body does not populate an Obsidian property.',
 },
 'gemini-cli': {
  title:'Connect Gemini CLI to Obsidian over HTTP',
  description:'Use the httpUrl setting in Gemini CLI and check an Obsidian tag across a small sample vault.',
  setup:'The plugin serves Streamable HTTP on the path ending in <code>/mcp</code>. Use <code>httpUrl</code> for that endpoint. Merge the entry into the existing user settings so that other tools stay available.',
  heading:'Review a tagged reading queue',
  sample:'Create <strong>Reading/First.md</strong> containing <code>#weekend</code> and <strong>Reading/Second.md</strong> containing <code>#later</code>. Save both notes and allow Obsidian to update its tag index.',
  ask:'Use search_notes to find notes tagged #weekend. Return the matching paths without editing any notes.',
  check:'The list should include Reading/First.md. If the server is missing, check the JSON syntax and start a fresh CLI session. If only the tag is missing, check the spelling in Obsidian’s Tags view.',
 },
 'vs-code': {
  title:'Use Obsidian MCP tools in VS Code',
  description:'Add a user-scoped HTTP server in VS Code and verify that Copilot Chat can read the metadata for a note without opening the vault as a workspace.',
  setup:'VS Code uses a top-level <code>servers</code> map with an HTTP type. If the file already has a servers map, add only its <code>obsidian</code> entry. Keep the configuration in your user profile so the project stays free of private headers.',
  heading:'Check a note property from the editor',
  sample:'In Obsidian, add a text property named <code>owner</code> with value <code>Jules</code> to <strong>Release.md</strong>. In Copilot Chat choose a mode with tools available and enable the relevant tool if needed.',
  ask:'Use get_note_metadata on Release.md. Read the owner property and tell me who should review the release. Do not edit this workspace or the note.',
  check:'The metadata should show Jules. If no tools appear, check the server status in the MCP server list. In a remote window, make sure the MCP client is running where the desktop vault is open.',
 },
 'claude-desktop': {
  title:'Connect Claude Desktop to a local Obsidian vault',
  description:'Use a local stdio bridge for Claude Desktop, verify it with a meeting note and distinguish launch errors from vault errors.',
  setup:'This example launches a local process that forwards Claude Desktop requests to the HTTP server in Obsidian. It requires Node.js and a separately maintained bridge. Review the linked package and keep its configuration private. With an existing configuration, merge just the Obsidian entry.',
  heading:'Check the bridge with a meeting note',
  sample:'Open <strong>Standup.md</strong> in a test vault. Type <q>Rae will draft the outline. We still need a reviewer.</q> Save the note, leave it active and start a new conversation.',
  ask:'Use get_active_file to list one assigned action and one open question in the current note. Do not write to the vault.',
  check:'Rae owns the outline and the reviewer is unknown. If the bridge cannot start, check that the desktop app can locate <code>npx</code>. If it starts but cannot connect, compare the URL in the entry to the plugin’s Local URL.',
 },
 'openclaw': {
  title:'Use the Obsidian skill in OpenClaw',
  description:'Install the bundled OpenClaw skill, check the helper with a read-only call and verify it against recent notes in a sample vault.',
  setup:'The repository includes a shell helper for the skill. It needs <code>curl</code> and <code>jq</code> on the computer running Obsidian. If you have a custom workspace, use its skills folder. Check for an existing copy before copying files.',
  heading:'Confirm that the helper can see a recent edit',
  sample:'Save a test note called <strong>Greenhouse.md</strong>. From the installed skill directory run <code>./scripts/obsidian-mcp.sh tools</code> to check the tool names, then start a new session in that workspace.',
  ask:'Use the Obsidian skill to call list_recent_notes with count 3. Return only the note paths. Leave the notes untouched.',
  check:'Look for Greenhouse.md among the latest edits. If the helper works in a shell but the agent cannot find it, verify the selected workspace and start a fresh session. The helper reads its own port setting if your vault uses a custom port.',
 },
}
function clientArticle(client){
 const [name,slug,steps,config,source]=client
 const w=walkthroughs[slug]
 const code=typeof config==='string'?config:JSON.stringify(config,null,2)
 return `<p class="lede">${w.description}</p>
<h2>Set up ${name}</h2>
${promptFor(name,slug)}
<p><a href="../getting-started/">Enable the plugin in a sample vault</a>, then use <strong>Settings → MCP Server → Copy URL</strong>. The examples use port 27123. Enter your token locally and keep private settings out of shared files.</p>
<p>${w.setup}</p><p>${steps}</p>
<pre>${code}</pre><button type="button">Copy setup</button> &nbsp; <a href="${source}">${name==='Claude Desktop'?'Bridge package':name+' reference'} ↗</a>
<h2>${w.heading}</h2><p>${w.sample}</p>
<blockquote>${w.ask}</blockquote><button type="button">Copy test prompt</button>
<h2>What to check</h2><p>${w.check}</p>
<p><a href="../troubleshooting/">Troubleshoot the connection</a> · <a href="../#clients">Choose another client</a></p>`
}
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
<p>Pick a walkthrough to try a read-only example, or expand a quick setup below.</p>
<ul class="walkthroughs">${clients.map(([name,slug])=>`<li><a href="${slug}/">${name}</a></li>`).join('')}</ul>
${prep}
${clients.map((client,i)=>`<details name="client" ${i===0?'open':''}><summary>${client[0]}</summary>${guide(client)}<a href="${client[1]}/">Full ${client[0]} guide →</a></details>`).join('')}
<h2>Try it with a sample vault</h2>
<p><code>search_content</code> &nbsp; “Find notes that mention the print edition. Show the matching lines and filenames.”</p>
<p><code>append_daily_note</code> &nbsp; “Draft a reminder to check the proofs. Wait for my approval before adding it to today’s note.”</p>
<a href="${repo}#available-tools">Browse all tools →</a>`],
['getting-started/','Set up MCP Server in Obsidian','Install the desktop plugin and verify a read-only request from your AI client.',`
<h2>1. Enable the plugin</h2><p>Open <a href="${install}">MCP Server in Community Plugins</a> on desktop. Choose Install, then Enable. Check the plugin ID <code>mcp-server</code> and repository <a href="${repo}">Leonezz/obsidian-mcp-server</a> if several results look similar. Keep the vault open.</p>
<h2>2. Choose what to share</h2><p>Start with a test vault. In the plugin settings, keep authentication on and review excluded paths and tags. A local connection still lets your AI client send retrieved text to its model provider.</p>
<h2>3. Add a Streamable HTTP connection</h2><p>In Settings → MCP Server, choose <strong>Copy URL</strong>. If the port is busy, choose a free port, select Apply and copy the new address.</p><pre>${url}</pre>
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
 const slug=client[1]
 const article=walkthroughs[slug]
 pages.push([slug+'/',article.title,article.description,clientArticle(client)])
}
pages.push(['feedback/','How did it go?','Share anonymous feedback about connecting an AI client to Obsidian MCP Server.',`
<p class="lede">Two quick questions about your last attempt. No sign-in required, even if you never got connected.</p>
<form id="feedback" method="post" autocomplete="off">
<label for="client">Which client did you try?</label>
<select id="client" name="client" required>
<option value="">Choose a client</option>
${clients.map(([name,id])=>`<option value="${id}">${name}</option>`).join('')}
<option value="other">Other</option>
</select>
<fieldset><legend>Did you get the task done?</legend>
<label><input type="radio" name="result" value="yes" required> Yes</label>
<label><input type="radio" name="result" value="partly"> Partly</label>
<label><input type="radio" name="result" value="no"> No</label></fieldset>
<label for="note">What did you try, and where did you get stuck? (optional)</label>
<textarea id="note" name="note" maxlength="600" rows="4" aria-describedby="privacy" placeholder="I wanted to add tasks from a meeting to my daily note."></textarea>
<input hidden name="website" tabindex="-1" autocomplete="off">
<p id="privacy">600 characters max. Leave out private notes, names, file paths and tokens. Only your answers and the UTC date are saved privately for 90 days. Cloudflare processes connection data for delivery and rate limiting. Your IP address is not stored with your answers.</p>
<button type="submit" disabled>Send anonymous feedback</button>
<noscript>Enable JavaScript to submit privately.</noscript>
</form>
<p role="status" id="status" tabindex="-1"></p>
<p>Prefer a public conversation? <a href="${repo}/issues/63">Reply on GitHub ↗</a></p>`])
const schema={'@context':'https://schema.org','@type':'SoftwareApplication',name:'MCP Server',url:base,applicationCategory:'DeveloperApplication',operatingSystem:'Windows, macOS, Linux',downloadUrl:install,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}}
mkdirSync('public',{recursive:true})
copyFileSync('site/style.css','public/style.css')
copyFileSync('site/favicon.ico','public/favicon.ico')
for(const [path,title,desc,body] of pages){
 const root=path?'../':'./'
 mkdirSync('public/'+path,{recursive:true})
 writeFileSync('public/'+path+'index.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${base+path}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
${path?'':'<meta name="google-site-verification" content="JestxvuHQvaaCAan17reXWjuHr2GiyZAx4kqCk-JRWo"><meta name="msvalidate.01" content="9BC5DBF51F013256E2A269B19E2F8B1C">'}
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${base+path}">
<link rel="stylesheet" href="${root}style.css">${path?'':'<script type="application/ld+json">'+JSON.stringify(schema)+'</script>'}</head>
<body><header><a class="brand" href="${root}"><b>◈</b> Obsidian MCP Server</a><nav><a href="${root}getting-started/">Setup</a><a href="${root}#clients">Clients</a><a href="${root}faq/">FAQ</a><a href="${root}troubleshooting/">Troubleshooting</a><a href="${root}feedback/">Feedback</a></nav></header>
<main>${path?'<article><small>OBSIDIAN MCP SERVER / ' + (path==='feedback/'?'FEEDBACK':'GUIDE') + '</small><h1>'+title+'</h1>'+body+'</article>':body}</main>
<footer><a href="${repo}">GitHub ↗</a><a href="${root}feedback/">Share feedback</a><a href="${root}sitemap.xml">Sitemap</a></footer><script>
for(const button of document.querySelectorAll('button[type=button]')){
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
const form=document.getElementById('feedback')
if(form){
 const send=form.querySelector('button')
 const status=document.getElementById('status')
 form.onsubmit=async event=>{
  event.preventDefault()
  if(send.disabled)return
  send.disabled=true
  status.textContent='Sending…'
  try{
   const response=await fetch('https://obsidian-mcp-feedback.bowiez.workers.dev/feedback',{
    method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',
    body:JSON.stringify(Object.fromEntries(new FormData(form))),signal:AbortSignal.timeout(15000)
   })
   if(response.status===201){
    form.reset()
    form.hidden=true
    status.textContent='Thanks! Your feedback was saved privately.'
    status.focus()
    return
   }
   status.textContent=response.status===429?'Please wait a minute before trying again.':'Could not save your feedback. Check your answers and try again.'
  }catch{
   status.textContent='Could not confirm delivery. Check your connection and try again.'
  }
  send.disabled=false
 }
 send.disabled=false
}
</script></body></html>`)
}
if (new Set(pages.map(([path])=>path)).size!==pages.length) throw new Error('Duplicate guide URL')
writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+pages.map(([p])=>'  <url><loc>'+base+p+'</loc></url>').join('\n')+'\n</urlset>\n')
writeFileSync('public/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'sitemap.xml\n')
