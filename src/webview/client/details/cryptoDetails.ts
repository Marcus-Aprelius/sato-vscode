import { vscode } from "../globals";
import { renderDetails } from "./index";
import { renderStatus } from "../status";
import { relativeDateTooltip } from "../dateFormat";
import { openQrCodeGeneratorWithValue } from "../modals";
import { createButton, createCopyIconButton } from "../dom";
import { hasArchivePreviewTab } from "./archivePreviewSupport";
import { getCliCommandSet, getCliCommands } from "./cliCommands";
import { getPrivateKeyValue, renderPrivateKeyBlock} from "./privateKey";
import { app, archivePreviewCache, archivePreviewLoading } from "../state";
import { bitsToBytesTooltip, bytesToKilobytesTooltip } from "../sizeFormat";
import { DAY_MILLISECONDS, daysUnitLabel, parseDateTimestamp } from "../dateFormat";
import { countCryptoEmptyValues, emptyValuesButtonText, emptyValuesButtonTitle } from "./emptyValues";
import { isCryptoContainer, isCryptoContainerUnlocked, isOpenPgpMessage, isVeraCryptContainer } from "../crypto/containerTypes";

import type { ClientEntry } from "../types";

export function renderCryptoDetails(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const vcardContact = entry.values?.Type === "vCard Contact";
    normalizeCryptoDetailsTab(entry);
    renderCryptoDetailsTabs(container, entry);

    if (app.detailsTab === "cli") {
        renderCliTab(container, entry);
        return;
    }

    if (app.detailsTab === "preview") {
        if (vcardContact) {
            renderVcardPreviewTab(container, entry);
        } else {
            renderArchivePreviewTab(container, entry);
        }

        return;
    }

    if (app.detailsTab === "privateKey") {
        renderPrivateKeyTab(container, entry);
        return;
    }

    if (app.detailsTab === "details") {
        renderDetailsTab(container, entry);
        return;
    }

    const actions = document.createElement("div");
    actions.className = "actions";

    if (!vcardContact) {
        const emptyValuesCount = countCryptoEmptyValues(entry);

        const toggleEmpty = createButton(app.showEmptyValues
            ? "btn primary crypto-toggle-empty-btn"
            : "btn danger crypto-toggle-empty-btn", emptyValuesButtonText(app.showEmptyValues, emptyValuesCount)
        );

        toggleEmpty.disabled = emptyValuesCount === 0;
        toggleEmpty.title = emptyValuesButtonTitle(app.showEmptyValues, emptyValuesCount);

        toggleEmpty.addEventListener("click", () => {
            if (emptyValuesCount === 0) {
                return;
            }

            app.showEmptyValues = !app.showEmptyValues;
            renderDetails();
            renderStatus();
        });

        actions.appendChild(toggleEmpty);
    }

    const passwordlessPkcs12 = entry.values?.Type === "PKCS#12 Container" && (entry.values?.Protection || "").trim().toLowerCase() === "none";

    if (isCryptoContainer(entry) && !isVeraCryptContainer(entry) && !passwordlessPkcs12) {
        const containerUnlocked = isCryptoContainerUnlocked(entry);
        const openPgp = isOpenPgpMessage(entry);
        const ageFile = entry.values?.Type === "age Encrypted File";

        const containerButton = createButton(containerUnlocked
                ? "btn danger crypto-container-lock-btn" : "btn primary crypto-container-lock-btn", openPgp
                    ? (containerUnlocked ? "Hide Decrypted Content" : "Decrypt Message") : ageFile
                        ? (containerUnlocked? "Hide Decrypted Content" : "Decrypt File") : (containerUnlocked ? "Lock Container" : "Unlock Container")
        );

        containerButton.addEventListener("click", () => {
            if (containerUnlocked) {
                vscode.postMessage({type: "lockCryptoContainer",entryId: entry.id});
                return;
            }

            vscode.postMessage({type: "prepareCryptoUnlock", entryId: entry.id});
        });

        actions.appendChild(containerButton);
    }

    if (actions.childElementCount > 0) {
        container.appendChild(actions);
    }

    renderCryptoValuesTable(container, entry);
}

function renderCryptoValuesTable(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const table = document.createElement("table");
    const fields = entry.fields || [];

    for (const field of fields) {
        if (field === "Details") {
            continue;
        }

        const text = entry.values && entry.values[field] !== undefined ? entry.values[field] : "";

        if (!app.showEmptyValues && !text) {
            continue;
        }

        const tr = document.createElement("tr");
        const tdLabel = document.createElement("td");
        tdLabel.className = "label";
        tdLabel.textContent = field;

        const tdValue = document.createElement("td");
        const value = document.createElement("div");
        value.className = "value";

        const span = document.createElement("span");

        if (field === "Summary" && entry.hasPrivateKey) {
            const marker = " detected.";
            const markerIndex = text.indexOf(marker);

            if (markerIndex >= 0) {
                const linkText = text.slice(0, markerIndex + marker.length);
                const remainder = text.slice(markerIndex + marker.length);
                const link = document.createElement("button");

                link.type = "button";
                link.className = "details-inline-link";
                link.textContent = linkText;
                link.title = "Open the Private Key tab";
                link.addEventListener("click", () => { openPrivateKeyTab(entry); });
                span.appendChild(link);

                if (remainder) {
                    span.appendChild(document.createTextNode(remainder));
                }

            } else {
                span.textContent = text || "(empty)";
            }

        } else {
            span.textContent = text || "(empty)";
        }

        if (text && field === "Valid to") {
            span.title = formatDaysFromNow(text, "left");
        }

        if (text && field === "Valid from") {
            span.title = formatDaysFromNow(text, "ago");
        }

        if (text && (field === "File size" || field === "Container size" || field === "Compressed size" || field === "Uncompressed size")) {
            span.title = bytesToKilobytesTooltip(text);
        }

        if (text && isDateField(field)) {const tooltip = relativeDateTooltip(text);
            if (tooltip) {
                span.title = tooltip;
            }
        }

        if (text && (field === "Key size" || field === "Key Size")) {
            span.title = bitsToBytesTooltip(text);
        }

        value.appendChild(span);
        const qrValue = vcardQrValue(entry, field, text);

        if (qrValue) {
            const qrButton = createVcardQrButton(field, qrValue);
            value.appendChild(qrButton);
        }

        const copy = createCopyIconButton("Copy");
        copy.disabled = !text;

        copy.addEventListener("click", () => {
            if (!text) {
                return;
            }

            vscode.postMessage({type: "copyText", text});
        });

        value.appendChild(copy);
        tdValue.appendChild(value);
        tr.appendChild(tdLabel);
        tr.appendChild(tdValue);
        table.appendChild(tr);
    }

    container.appendChild(table);
}

function vcardQrValue(
    entry: ClientEntry,
    field: string,
    value: string
): string {
    if (entry.values?.Type !== "vCard Contact" || !value) {
        return "";
    }

    if (field === "Given name") {
        return value.trim();
    }

    if (field === "Phone") {
        const firstPhone = value.split(/\r?\n/, 1)[0].trim();
        return firstPhone.replace(/\s+\([^()]+\)\s*$/, "").replace(/^tel:/i, "").trim();
    }

    return "";
}

function createVcardQrButton(
    field: string,
    value: string
): HTMLButtonElement {
    const button = document.createElement("button");
    const title = `Show ${field.toLowerCase()} as QR code`;

    button.type = "button";
    button.className = "icon-btn";
    button.title = title;
    button.setAttribute("aria-label", title);

    button.innerHTML = `
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <path fill="currentColor" d="M1 1h6v6H1V1zm2 2v2h2V3H3zm6-2h6v6H9V1zm2 2v2h2V3h-2zM1 9h6v6H1V9zm2 2v2h2v-2H3zm6-2h2v2H9V9zm4 0h2v4h-2V9zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z"/>
        </svg>
    `;

    button.addEventListener("click", () => { openQrCodeGeneratorWithValue(value); });
    return button;
}

function formatDaysFromNow(
    value: string,
    mode: "left" | "ago"
): string {
    const timestamp = parseDateTimestamp(value);

    if (timestamp === undefined) {
        return "";
    }

    const difference = mode === "left" ? timestamp - Date.now() : Date.now() - timestamp;
    const days = Math.max(0, mode === "left" ? Math.ceil(difference / DAY_MILLISECONDS): Math.floor(difference / DAY_MILLISECONDS));
    const unit = daysUnitLabel(days);

    return mode === "left" ? `${days} ${unit} left` : `${days} ${unit} ago`;
}

function normalizeCryptoDetailsTab(
    entry: ClientEntry
): void {
    if (app.detailsTab === "info") {
        return;
    }

    if (app.detailsTab === "cli") {
        if (getCliCommands(entry).length === 0) {
            app.detailsTab = "info";
        }

        return;
    }

    if (app.detailsTab === "preview") {
        const previewAvailable = entry.values?.Type === "vCard Contact" || (app.state.vaultFormat === "archive" && hasArchivePreviewTab(entry));

        if (!previewAvailable) {
            app.detailsTab = "info";
        }

        return;
    }

    if (app.detailsTab === "details") {
        if (!entry.values?.Details) {
            app.detailsTab = "info";
        }

        return;
    }

    if (app.detailsTab === "privateKey") {
        if (!entry.hasPrivateKey) {
            app.detailsTab = "info";
        }
    }
}

function renderCryptoDetailsTabs(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const tabs = document.createElement("div");
    tabs.className = "details-tabs";

    const infoTab = createButton(app.detailsTab === "info" ? "details-tab active" : "details-tab", "Info");
    infoTab.addEventListener("click", () => { app.detailsTab = "info"; renderDetails(); });
    tabs.appendChild(infoTab);

    if (entry.values?.Type === "vCard Contact") {
        const previewTab = createButton(app.detailsTab === "preview" ? "details-tab active" : "details-tab", "Preview");
        previewTab.addEventListener("click", () => { app.detailsTab = "preview"; renderDetails(); });
        tabs.appendChild(previewTab);
    }

    if (entry.values?.Details) {
        const detailsTab = createButton(app.detailsTab === "details" ? "details-tab active" : "details-tab", "Details");
        detailsTab.addEventListener("click", () => { app.detailsTab = "details"; renderDetails(); });
        tabs.appendChild(detailsTab);
    }

    if (app.state.vaultFormat === "archive" && hasArchivePreviewTab(entry)) {
        const previewTab = createButton(app.detailsTab === "preview" ? "details-tab active" : "details-tab", "Preview");

        previewTab.addEventListener("click", () => {
            app.detailsTab = "preview";
            renderDetails();
        });

        tabs.appendChild(previewTab);
    }

    if (entry.hasPrivateKey) {
        const privateKeyTab = createButton(app.detailsTab === "privateKey" ? "details-tab active" : "details-tab", "Private Key");
        privateKeyTab.addEventListener("click", () => { openPrivateKeyTab(entry); });
        tabs.appendChild(privateKeyTab);
    }

    const cliCommands = getCliCommands(entry);
    
    if (cliCommands.length > 0) {
        const cliTab = createButton(app.detailsTab === "cli" ? "details-tab active" : "details-tab", "CLI");
        
        cliTab.addEventListener("click", () => {
            app.detailsTab = "cli";
            renderDetails();
        });
        
        tabs.appendChild(cliTab);
    }

    container.appendChild(tabs);
}

function renderCliTab(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const commandSet = getCliCommandSet(entry);
    const content = document.createElement("div");
    content.className = "cli-commands";

    if (!commandSet) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "Equivalent CLI commands is not available for this file type.";
        content.appendChild(empty);
        container.appendChild(content);

        return;
    }

    const changeDirectoryCommand = `cd ${commandSet.workingDirectory}`;
    appendCliCommand(content, "Change dir:", changeDirectoryCommand);

    for (const command of commandSet.commands) {
        appendCliCommand(content, `${command.title}:`, command.command);
    }

    container.appendChild(content);
}

function appendCliCommand(
    container: HTMLElement,
    titleText: string,
    command: string
): void {
    const commandBlock = document.createElement("section");
    commandBlock.className = "cli-command";
    commandBlock.style.marginBottom = "12px";

    const title = document.createElement("div");
    title.className = "cli-command-title";
    title.textContent = titleText;
    title.style.marginBottom = "4px";

    const commandRow = document.createElement("div");
    commandRow.className = "cli-command-row";
    commandRow.style.display = "flex";
    commandRow.style.alignItems = "center";
    commandRow.style.gap = "8px";
    commandRow.style.width = "100%";

    const commandText = document.createElement("code");
    commandText.className = "cli-command-text";
    commandText.textContent = command;
    commandText.style.flex = "1 1 auto";
    commandText.style.minWidth = "0";
    commandText.style.overflowWrap = "anywhere";

    const copyButton = createCopyIconButton("Copy command to clipboard");
    copyButton.style.flex = "0 0 auto";
    copyButton.style.marginLeft = "auto";
    copyButton.addEventListener("click", () => { vscode.postMessage({type: "copyText", text: command}); });
    commandRow.appendChild(commandText);
    commandRow.appendChild(copyButton);
    commandBlock.appendChild(title);
    commandBlock.appendChild(commandRow);
    container.appendChild(commandBlock);
}

function renderPrivateKeyTab(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const privateKey = getPrivateKeyValue(entry.id);

    if (!privateKey) {
        const loading = document.createElement("div");
        loading.className = "empty";
        loading.textContent = "Loading private key...";
        container.appendChild(loading);

        return;
    }

    app.privateKeyVisible = true;
    renderPrivateKeyBlock(container, entry.id);
}

function isEmptyDetailsValue(
    value: string
): boolean {
    const normalized = value.trim().toUpperCase();
    return (normalized === "" || normalized === "<EMPTY>" || normalized === "<ABSENT>");
}

function countDetailsEmptyValues(
    fields: DetailsField[]
): number {
    return fields.reduce((count, field) => count + (isEmptyDetailsValue(field.value) ? 1 : 0), 0);
}

function renderDetailsTab(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const details = entry.values?.Details || "";
    const fields = parseDetailsFields(details);

    if (fields.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "No details available.";
        container.appendChild(empty);

        return;
    }

    const emptyValuesCount = countDetailsEmptyValues(fields);
    const actions = document.createElement("div");
    actions.className = "actions";

    const toggleEmpty = createButton(
        app.showEmptyValues ? "btn primary crypto-toggle-empty-btn" : "btn danger crypto-toggle-empty-btn",
        emptyValuesButtonText(app.showEmptyValues, emptyValuesCount)
    );

    toggleEmpty.disabled = emptyValuesCount === 0;
    toggleEmpty.title = emptyValuesButtonTitle(app.showEmptyValues, emptyValuesCount);

    toggleEmpty.addEventListener("click", () => {
        if (emptyValuesCount === 0) {
            return;
        }

        app.showEmptyValues = !app.showEmptyValues;
        renderDetails();
        renderStatus();
    });

    actions.appendChild(toggleEmpty);
    if (actions.childElementCount > 0) {
        container.appendChild(actions);
    }

    const table = document.createElement("table");

    for (const field of fields) {
        const empty = isEmptyDetailsValue(field.value);

        if (!app.showEmptyValues && empty) {
            continue;
        }

        const tr = document.createElement("tr");
        const tdLabel = document.createElement("td");
        tdLabel.className = "label";
        tdLabel.textContent = field.label;

        const tdValue = document.createElement("td");
        const value = document.createElement("div");
        value.className = "value";

        const span = document.createElement("span");
        const displayValue = empty ? "(empty)" : normalizeDetailsValue(field.value);
        span.textContent = displayValue;

        const sizeTooltip = formatBitsAsKilobytes(displayValue);

        if (sizeTooltip) {
            span.title = sizeTooltip;
        }

        const copy = createCopyIconButton(`Copy ${field.label}`);
        copy.disabled = empty;

        copy.addEventListener("click", () => {
            if (empty) {
                return;
            }

            vscode.postMessage({type: "copyText", text: field.value});
        });

        value.appendChild(span);
        value.appendChild(copy);
        tdValue.appendChild(value);

        tr.appendChild(tdLabel);
        tr.appendChild(tdValue);
        table.appendChild(tr);
    }

    container.appendChild(table);
}

interface DetailsField {
    label: string;
    value: string;
}

function parseDetailsFields(
    details: string
): DetailsField[] {
    const fields: DetailsField[] = [];
    const lines = details.replace(/\r\n/g, "\n").split("\n");

    let section = "";
    let current: DetailsField | undefined;

    for (const rawLine of lines) {
        const line = rawLine.trim();

        if (!line) {
            current = undefined;
            continue;
        }

        if (!line.includes(":")) {
            if (line === "Bag Attributes" || line === "Certificate bag" || line === "PKCS7 Data") {
                section = line;
                current = undefined;
                continue;
            }

            if (current) {
                current.value += `\n${line}`;
                continue;
            }

            const previousField = fields.at(-1);

            if (previousField) {
                previousField.value += `\n${line}`;
                current = previousField;
                continue;
            }

            fields.push({label: section || "Details", value: line});
            current = fields.at(-1);
            continue;
        }

        const separatorIndex = line.indexOf(":");
        const label = line.slice(0, separatorIndex).trim();
        const value = line.slice(separatorIndex + 1).trim();
        const fullLabel = section ? `${section}: ${label}` : label;

        current = {label: fullLabel, value};
        fields.push(current);
    }

    return fields;
}

function normalizeDetailsValue(
    value: string
): string {
    return value.replace(/^\[(\d+\s+bits?)\]$/i, "$1");
}

function formatBitsAsKilobytes(
    value: string
): string {
    const match = value.match(/^(\d+)\s+bits?$/i);

    if (!match) {
        return "";
    }

    const bits = Number.parseInt(match[1], 10);

    if (!Number.isFinite(bits)) {
        return "";
    }

    const kilobytes = bits / 8 / 1024;
    return `${kilobytes.toFixed(2)} KB`;
}

function openPrivateKeyTab(
    entry: ClientEntry
): void {
    const privateKey = getPrivateKeyValue(entry.id);
    app.detailsTab = "privateKey";

    if (!privateKey) {
        vscode.postMessage({type: "revealPrivateKey", entryId: entry.id});

        return;
    }

    app.privateKeyVisible = true;
    renderDetails();
    renderStatus();
}

function renderVcardPreviewTab(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const preview = document.createElement("pre");
    preview.className = "archive-preview archive-preview-text";

    const lines: string[] = [];
    const values = entry.values || {};

    addVcardPreviewField(lines, "", values["Formatted name"] || entry.title);
    addVcardPreviewField(lines, "Phone", values.Phone);
    addVcardPreviewField(lines, "Given name", values["Given name"]);
    addVcardPreviewField(lines, "Family name", values["Family name"]);
    addVcardPreviewField(lines, "Email", values.Email);
    addVcardPreviewField(lines, "Organization", values.Organization);
    addVcardPreviewField(lines, "Title", values.Title);
    addVcardPreviewField(lines, "Address", values.Address);
    addVcardPreviewField(lines, "Note", values.Note);
    addVcardPreviewField(lines, "Version", values.Version);

    preview.textContent = lines.length > 0 ? lines.join("\n\n") : "No contact information is available.";
    container.appendChild(preview);
}

function addVcardPreviewField(
    lines: string[],
    label: string,
    value: string | undefined
): void {
    const normalizedValue = value?.trim();

    if (!normalizedValue) {
        return;
    }

    lines.push(label ? `${label}\n${normalizedValue}` : normalizedValue);
}

function renderArchivePreviewTab(
    container: HTMLElement,
    entry: ClientEntry
): void {
    const preview = document.createElement("div");
    preview.className = "archive-preview";
    const cached = archivePreviewCache.get(entry.id);

    if (cached) {
        renderArchivePreviewContent(preview, cached);
        container.appendChild(preview);

        return;
    }

    const loading = document.createElement("div");
    loading.className = "empty";
    loading.textContent = "Loading preview...";
    preview.appendChild(loading);
    container.appendChild(preview);

    if (archivePreviewLoading.has(entry.id)) {
        return;
    }

    archivePreviewLoading.add(entry.id);
    vscode.postMessage({type: "previewArchiveEntry", entryId: entry.id});
}

function renderArchivePreviewContent(
    container: HTMLElement,
    preview: {
        entryId: string;
        kind: | "text" | "image" | "unsupported" | "error";
        content?: string;
        mimeType?: string;
        message?: string;
    }
): void {
    if (preview.kind === "text" && preview.content !== undefined) {
        const text = document.createElement("pre");
        text.className = "archive-preview-text";
        text.textContent = preview.content;
        container.appendChild(text);

        return;
    }

    if (preview.kind === "image" && preview.content && preview.mimeType) {
        const image = document.createElement("img");
        image.className = "archive-preview-image";
        image.alt = "Archive file preview";
        image.src = `data:${preview.mimeType};base64,` + preview.content;
        container.appendChild(image);

        return;
    }

    const message = document.createElement("div");
    message.className = "empty";
    message.textContent = preview.message || (preview.kind === "unsupported" ? "Preview is not available for this file type." : "Failed to load the file preview.");
    container.appendChild(message);
}

function isDateField(
    field: string
): boolean {
    const normalized = field.trim().toLowerCase();

    return (
        normalized === "modified" ||
        normalized === "created" ||
        normalized === "updated" ||
        normalized === "expires" ||
        normalized === "expiration" ||
        normalized === "valid from" ||
        normalized === "valid to" ||
        normalized.endsWith(" date") ||
        normalized.endsWith(" time") ||
        normalized.endsWith(" timestamp")
    );
}
