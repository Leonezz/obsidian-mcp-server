import * as crypto from "crypto";
import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import { isServerPort, localEndpoint } from "./types";
import type McpPlugin from "./main";

export class McpSettingTab extends PluginSettingTab {
  private plugin: McpPlugin;

  constructor(app: App, plugin: McpPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    new Setting(containerEl).setName("Server").setHeading();

    const endpoint = new Setting(containerEl)
      .setName("Local URL")
      .setDesc(localEndpoint(this.plugin.settings.port))
      .addButton((button) => button.setButtonText("Copy URL").onClick(async () => {
        try {
          await navigator.clipboard.writeText(localEndpoint(this.plugin.settings.port));
          new Notice("Local URL copied");
        } catch {
          new Notice("Copy the local URL from settings manually.");
        }
      }));

    let draftPort = String(this.plugin.settings.port);
    new Setting(containerEl)
      .setName("Server port")
      .setDesc("Choose a port from 1024 to 65535. Apply to restart, then update your client URL.")
      .addText((text) => text.setValue(draftPort).onChange((value) => {
        draftPort = value.trim();
      }))
      .addButton((button) => button.setButtonText("Apply").onClick(async () => {
        const port = Number(draftPort);
        if (!/^\d+$/.test(draftPort) || !isServerPort(port)) {
          new Notice("Enter a whole number from 1024 to 65535.");
          return;
        }
        if (port === this.plugin.settings.port) return;
        this.plugin.settings.port = port;
        await this.plugin.saveSettings();
        endpoint.setDesc(localEndpoint(port));
        this.plugin.restartServer();
      }));

    new Setting(containerEl)
      .setName("Listen address")
      .setDesc(
        'Use 127.0.0.1 for clients on this computer. Choosing 0.0.0.0 exposes the server on all IPv4 interfaces.',
      )
      .addDropdown((dropdown) =>
        dropdown
          .addOption("127.0.0.1", "127.0.0.1 (localhost only)")
          .addOption("0.0.0.0", "0.0.0.0 (all interfaces)")
          .setValue(this.plugin.settings.listenAddress)
          .onChange(async (value) => {
            if (value === "0.0.0.0") {
              new Notice("Binding to 0.0.0.0 — ensure authentication is enabled");
            }
            this.plugin.settings.listenAddress = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Require authentication")
      .setDesc(
        "Require bearer token for all connections; disable for easier local development.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.requireAuth)
          .onChange(async (value) => {
            if (!value) {
              new Notice("Authentication disabled — any client that can reach the server can access your vault");
            }
            this.plugin.settings.requireAuth = value;
            await this.plugin.saveSettings();
            this.display();
            this.plugin.restartServer();
          }),
      );

    if (this.plugin.settings.requireAuth) {
      new Setting(containerEl)
        .setName("Auth token")
        .setDesc(
          "Required for connecting. Use the Authorization header: Bearer <token>",
        )
        .addText((text) =>
          text.setValue(this.plugin.settings.authToken).setDisabled(true),
        )
        .addExtraButton((btn) =>
          btn.setIcon("copy").onClick(() => {
            void navigator.clipboard.writeText(this.plugin.settings.authToken);
            new Notice("Token copied");
          }),
        );

      new Setting(containerEl).setName("Regenerate token").addButton((btn) =>
        btn
          .setButtonText("Regenerate")
          .setWarning()
          .onClick(async () => {
            this.plugin.settings.authToken = crypto
              .randomBytes(16)
              .toString("hex");
            await this.plugin.saveSettings();
            this.display();
            this.plugin.restartServer();
          }),
      );
    }

    new Setting(containerEl)
      .setName("Access control: blacklist")
      .setDesc(
        'One rule per line; paths like "secret/" block folders, tags like "#secret" block by tag.',
      )
      .addTextArea((text) =>
        text
          .setPlaceholder("Secret/\n#private")
          .setValue(this.plugin.settings.blacklist)
          .onChange(async (value) => {
            this.plugin.settings.blacklist = value;
            await this.plugin.saveSettings();
          }),
      );

    // --- Agent Instructions Section ---
    new Setting(containerEl).setName("Agent instructions").setHeading();

    new Setting(containerEl)
      .setName("Enable instructions")
      .setDesc(
        "Send vault context and usage guidelines to AI agents on connect. Server restarts on change.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableInstructions)
          .onChange(async (value) => {
            this.plugin.settings.enableInstructions = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Include vault structure")
      .setDesc("Include top-level folder names in instructions.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.includeVaultStructure)
          .onChange(async (value) => {
            this.plugin.settings.includeVaultStructure = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Custom instructions")
      .setDesc(
        "Additional instructions appended to the agent context. Server restarts on change.",
      )
      .addTextArea((text) =>
        text
          .setPlaceholder(
            "Example: always use #project tag when creating notes",
          )
          .setValue(this.plugin.settings.customInstructions)
          .onChange(async (value) => {
            this.plugin.settings.customInstructions = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    // --- Prompts Section ---
    new Setting(containerEl).setName("Format guides (prompts)").setHeading();

    new Setting(containerEl)
      .setName("Enable prompts")
      .setDesc(
        "Expose Obsidian format reference guides as prompts; server restarts on change.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enablePrompts)
          .onChange(async (value) => {
            this.plugin.settings.enablePrompts = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Obsidian Markdown guide")
      .setDesc("Wikilinks, embeds, callouts, frontmatter, tags.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableMarkdownGuide)
          .onChange(async (value) => {
            this.plugin.settings.enableMarkdownGuide = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("JSON canvas guide")
      .setDesc(".canvas file format reference.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableCanvasGuide)
          .onChange(async (value) => {
            this.plugin.settings.enableCanvasGuide = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Obsidian bases guide")
      .setDesc(".base file format reference.")
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableBasesGuide)
          .onChange(async (value) => {
            this.plugin.settings.enableBasesGuide = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    // --- Resources Section ---
    new Setting(containerEl).setName("Resources").setHeading();

    new Setting(containerEl)
      .setName("Enable resources")
      .setDesc(
        "Expose vault content as resources (notes, tags, folders, daily notes); server restarts on change.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableResources)
          .onChange(async (value) => {
            this.plugin.settings.enableResources = value;
            await this.plugin.saveSettings();
            this.plugin.restartServer();
          }),
      );

    new Setting(containerEl)
      .setName("Enable resource subscriptions")
      .setDesc(
        "Notify connected AI agents when vault files change. Requires plugin restart.",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableResourceSubscriptions)
          .onChange(async (value) => {
            this.plugin.settings.enableResourceSubscriptions = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Max resources listed")
      .setDesc(
        "Maximum number of resources returned in list operations (1-5000).",
      )
      .addText((text) =>
        text
          .setValue(String(this.plugin.settings.maxResourcesListed))
          .onChange(async (value) => {
            const num = parseInt(value, 10);
            if (isNaN(num) || num < 1 || num > 5000) return;
            this.plugin.settings.maxResourcesListed = num;
            await this.plugin.saveSettings();
          }),
      );

    // --- Smart Features Section ---
    new Setting(containerEl).setName("Smart features").setHeading();

    new Setting(containerEl)
      .setName("Smart annotations")
      .setDesc(
        "Add contextual hints to read_note/get_active_file responses (draft status, large note warnings, broken links).",
      )
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableSmartAnnotations)
          .onChange(async (value) => {
            this.plugin.settings.enableSmartAnnotations = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Feedback and support")
      .setDesc("Share feedback without signing in, or star the project on GitHub. Both links open in your browser.")
      .addButton((button) => button.setButtonText("Give feedback").onClick(() => {
        window.open("https://obsidian-mcp.zhuwenq.cc/feedback/", "_blank", "noopener,noreferrer");
      }))
      .addButton((button) => button.setButtonText("Star on GitHub").onClick(() => {
        window.open("https://github.com/Leonezz/obsidian-mcp-server", "_blank", "noopener,noreferrer");
      }));

    // --- Sessions Section ---
    this.renderSessionsSection(containerEl);

    // --- Stats Section ---
    this.renderStatsSection(containerEl);
  }

  private renderSessionsSection(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Active sessions").setHeading();

    const summaries = this.plugin.mcpServer.getSessionSummaries();

    if (summaries.length === 0) {
      containerEl.createEl("p", {
        text: "No active sessions.",
        cls: "mcp-stats-empty",
      });
      return;
    }

    const table = containerEl.createEl("table", { cls: "mcp-stats-table" });
    const thead = table.createEl("thead");
    const headerRow = thead.createEl("tr");
    headerRow.createEl("th", { text: "Client" });
    headerRow.createEl("th", { text: "Session ID" });
    headerRow.createEl("th", { text: "Connected" });
    headerRow.createEl("th", { text: "Last active" });
    headerRow.createEl("th", { text: "Tool calls" });

    const tbody = table.createEl("tbody");
    for (const s of summaries) {
      const row = tbody.createEl("tr");
      const clientLabel = s.clientVersion
        ? `${s.clientName} (${s.clientVersion})`
        : s.clientName;
      row.createEl("td", { text: clientLabel });
      row.createEl("td", { text: `...${s.sessionId}` });
      row.createEl("td", { text: this.formatRelativeTime(s.connectedAt) });
      row.createEl("td", { text: this.formatRelativeTime(s.lastActiveAt) });
      row.createEl("td", { text: String(s.toolCalls.total) });
    }
  }

  private formatRelativeTime(isoString: string): string {
    const time = new Date(isoString).getTime();
    if (isNaN(time)) return "unknown";
    const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  }

  private renderStatsSection(containerEl: HTMLElement): void {
    new Setting(containerEl).setName("Tool usage statistics").setHeading();

    const stats = this.plugin.toolStats;
    const toolNames = Object.keys(stats);

    if (toolNames.length === 0) {
      containerEl.createEl("p", {
        text: "No tool usage recorded yet.",
        cls: "mcp-stats-empty",
      });
    } else {
      const table = containerEl.createEl("table", { cls: "mcp-stats-table" });
      const thead = table.createEl("thead");
      const headerRow = thead.createEl("tr");
      headerRow.createEl("th", { text: "Tool" });
      headerRow.createEl("th", { text: "Total" });
      headerRow.createEl("th", { text: "Successful" });
      headerRow.createEl("th", { text: "Failed" });

      const tbody = table.createEl("tbody");
      for (const name of toolNames.sort()) {
        const s = stats[name];
        const row = tbody.createEl("tr");
        row.createEl("td", { text: name });
        row.createEl("td", { text: String(s.total) });
        row.createEl("td", { text: String(s.successful) });
        row.createEl("td", { text: String(s.failed) });
      }
    }

    new Setting(containerEl)
      .setName("Reset statistics")
      .setDesc("Clear all tool usage statistics.")
      .addButton((btn) =>
        btn
          .setButtonText("Reset")
          .setWarning()
          .onClick(async () => {
            await this.plugin.resetStats();
            this.display();
            new Notice("Tool usage statistics reset");
          }),
      );
  }
}
