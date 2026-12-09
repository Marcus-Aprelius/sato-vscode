import { vscode } from "./globals";
import { applyTheme } from "./theme";
import { renderAll } from "./render";
import { renderStatus } from "./status";
import { openPendingSupportedFileMenu } from "./tree";
import { byId, createCopyIconButton } from "./dom";
import { bitsToBytesTooltip, bytesToKilobytesTooltip } from "./sizeFormat";
import { DAY_MILLISECONDS, daysUnitLabel, parseDateTimestamp } from "./dateFormat";
import { clearAllPrivateKeyValues, renderDetails, setPrivateKeyValue } from "./details";

import {
    app,
    archivePreviewCache,
    archivePreviewLoading,
    resetCryptoUiState,
    setClientState
} from "./state";

import type { ClientInitialState } from "./types";

import {
    closePrivateKeyPasswordModal,
    openPrivateKeyPasswordModal,
    showPrivateKeyPasswordError,
    closeModal,
    fillEntryModal,
    openUnlockModal,
    closeUnlockModal,
    openCryptoConverter,
    showArchiveUnlockError,
    openArchiveUnlockModal,
    closeArchiveUnlockModal,
    setOpenPgpPrivateKeyPath,
    openCryptoContainerUnlockModal,
    showCryptoContainerUnlockError,
    closeCryptoContainerUnlockModal,
    closeArchivePasswordModal,
    openArchivePasswordModal,
    showArchivePasswordError,
    setYamlJsonFileContent,
    setQrTextFileContent
} from "./modals";

import { updateToolbarForMode } from "./buttons";

interface InboundMessage { type: string; [key: string]: unknown;}

export function bindInboundMessages(): void {
    window.addEventListener("message", (event) => {
        const msg = event.data as InboundMessage;

        if (msg.type === "openUnlockModal") {
            openUnlockModal();
            return;
        }

        if (msg.type === "vaultLocked") {
            renderVaultLockedState();
            return;
        }

        if (msg.type === "unlockFailed") {
            const err = byId<HTMLElement>("unlock-error");
            const input = byId<HTMLInputElement>("unlock-password");

            err.textContent = String(msg.message || "Unlock failed.");
            err.style.display = "";

            input.select();
            input.focus();
            return;
        }

        if (msg.type === "cryptoContainerUnlockFailed") {
            showCryptoContainerUnlockError(String(msg.message || "Failed to unlock crypto container."));
            return;
        }

        if (msg.type === "cryptoUnlockReady") {
            const entryId = String(msg.entryId || "");

            if (!entryId) {
                return;
            }

            openCryptoContainerUnlockModal(entryId);
            return;
        }

        if (msg.type === "openPgpPrivateKeySelected") {
            const entryId = String(msg.entryId || "");
            const filePath = String(msg.filePath || "");

            if (!entryId || !filePath) {
                return;
            }

            setOpenPgpPrivateKeyPath(entryId, filePath);
            return;
        }

        if (msg.type === "yamlJsonFileOpened") {
            if (typeof msg.content !== "string" || typeof msg.filePath !== "string" || (msg.format !== "yaml" && msg.format !== "json")) {
                return;
            }

            setYamlJsonFileContent(msg.content, msg.format, msg.filePath);
            return;
        }

        if (msg.type === "cryptoConversionDirectorySelected") {
            const filePath = String(msg.filePath || "");

            if (!filePath) {
                return;
            }

            const input = document.getElementById("converter-output-file-path") as HTMLInputElement | null;

            if (input) {
                input.value = filePath;
                input.focus();
            }

            return;
        }

        if (msg.type === "cryptoConversionReady") {
            openCryptoConverter(
                msg.conversion as {
                    entryId: string;
                    initialTab?: "convert" | "extract";
                    fileName: string;
                    filePath: string;
                    type: string;
                    sourceFormat: string;
                    outputFormat: | "PEM" | "DER" | "RFC4716" | "PKCS8" | "RSA_PKCS1_PEM"
                        | "RSA_PKCS1_DER" | "RSA_PKCS8_PEM" | "RSA_PKCS8_DER" | "RSA_SPKI_PEM"
                        | "RSA_SPKI_DER" | "RSA_PUBLIC_PKCS1_PEM" | "RSA_PUBLIC_PKCS1_DER"| "EC_SEC1_PEM"
                        | "EC_SEC1_DER" | "EC_PKCS8_PEM" | "EC_PKCS8_DER" | "EC_SPKI_PEM" | "EC_SPKI_DER"
                        | "SPC_CMS_PEM" | "SPC_CERTIFICATES_PEM" | "SPC_CERTIFICATES_DER" | "SPC_CERTIFICATE_CHAIN_P7B";
                    availableOutputFormats: Array<{
                        value: | "PEM" | "DER" | "RFC4716" | "PKCS8" | "RSA_PKCS1_PEM" | "RSA_PKCS1_DER" 
                            | "RSA_PKCS8_PEM" | "RSA_PKCS8_DER" | "RSA_SPKI_PEM" | "RSA_SPKI_DER" 
                            | "RSA_PUBLIC_PKCS1_PEM" | "RSA_PUBLIC_PKCS1_DER" | "EC_SEC1_PEM" | "EC_SEC1_DER" 
                            | "EC_PKCS8_PEM" | "EC_PKCS8_DER" | "EC_SPKI_PEM" | "EC_SPKI_DER" | "SPC_CMS_PEM" 
                            | "SPC_CERTIFICATES_PEM" | "SPC_CERTIFICATES_DER" | "SPC_CERTIFICATE_CHAIN_P7B";
                        label: string;
                        extension: string;
                        outputFileName: string;
                    }>;
                    outputFileName: string;
                    subject: string;
                    issuer: string;
                    validTo: string;
                    sha256: string;
                }
            );

            return;
        }

        if (msg.type === "updateCheckResult") {
            renderUpdateCheckResult(msg);
            return;
        }

        if (msg.type === "vaultState") {
            clearAllPrivateKeyValues();
            setClientState(msg.state as ClientInitialState);
            closeUnlockModal();
            closeCryptoContainerUnlockModal();
            renderAll();
            updateToolbarForMode();
            openPendingSupportedFileMenu();

            return;
        }

        if (msg.type === "settingsUpdated") {
            app.settings = msg.settings as ClientInitialState["settings"];
            app.showEmptyValues = app.settings.showEmptyValuesByDefault;
            app.showVaultEmptyValues = app.settings.showEmptyValuesByDefault;

            applyTheme(app.settings.theme || "vscode");

            if (app.selectedEntryId) {
                renderDetails();
            }

            renderStatus();
            updateToolbarForMode();
            return;
        }

        if (msg.type === "secretRevealed") {
            const input = document.querySelector('input[data-entry-id="' + msg.entryId + '"][data-field="' + msg.field + '"]') as HTMLInputElement | null;

            if (input) {
                input.type = "text";
                input.value = String(msg.value || "");

                const container = input.parentElement;
                const reveal = container ? container.querySelector(".field-action-btn") : null;

                if (reveal) {
                    reveal.textContent = "Hide";
                }
            }

            return;
        }

        if (msg.type === "privateKeyRevealed") {
            const entryId = String(msg.entryId || "");
            const value = String(msg.value || "");

            if (!entryId || !value) {
                return;
            }

            app.privateKeyVisible = true;
            setPrivateKeyValue(entryId, value);
            renderDetails();
            renderStatus();

            return;
        }

        if (msg.type === "entryDetail") {
            fillEntryModal(msg.detail as {
                title: string;
                username: string;
                password: string;
                url: string;
                notes: string;
            });

            return;
        }

        if (msg.type === "openArchiveUnlock") {
            openArchiveUnlockModal();
            return;
        }

        if (msg.type === "archiveUnlockFailed") {
            showArchiveUnlockError(typeof msg.message === "string" ? msg.message : "Wrong password or unsupported encrypted archive.");
            return;
        }

        if (msg.type === "archiveUnlocked") {
            app.archiveUnlocked = true;
            closeArchiveUnlockModal();
            return;
        }

        if (msg.type === "archiveLocked") {
            app.archiveUnlocked = false;
            return;
        }

        if (msg.type === "openArchivePasswordChange") {
            openArchivePasswordModal(msg.mode === "set" ? "set" : "change");
            return;
        }

        if (msg.type === "archivePasswordChangeFailed") {
            showArchivePasswordError(typeof msg.message === "string" ? msg.message : "Failed to change the archive password.");
            return;
        }

        if (msg.type === "archivePasswordChanged") {
            app.archiveUnlocked = true;
            closeArchivePasswordModal();
            return;
        }

        if (msg.type === "openPrivateKeyPasswordChange") {
            const entryId = String(msg.entryId || "");
            const mode = msg.mode === "set" || msg.mode === "remove" ? msg.mode : "change";

            if (entryId) {
                openPrivateKeyPasswordModal(entryId, mode);
            }

            return;
        }

        if (msg.type === "privateKeyPasswordChangeFailed") {
            showPrivateKeyPasswordError(typeof msg.message === "string" ? msg.message : "Failed to change the private key password.");
            return;
        }

        if (msg.type === "privateKeyPasswordChanged") {
            closePrivateKeyPasswordModal();
            return;
        }

        if (msg.type === "archivePreview") {
            if (typeof msg.entryId !== "string" || typeof msg.kind !== "string") {
                return;
            }

            archivePreviewLoading.delete(msg.entryId);

            archivePreviewCache.set(msg.entryId, {
                entryId: msg.entryId,
                kind: msg.kind as | "text" | "image" | "unsupported" | "error",
                content: typeof msg.content === "string" ? msg.content : undefined,
                mimeType: typeof msg.mimeType === "string" ? msg.mimeType : undefined,
                message: typeof msg.message === "string" ? msg.message : undefined
            });

            if (app.selectedEntryId === msg.entryId && app.detailsTab === "preview") {
                renderDetails();
            }

            return;
        }

        if (msg.type === "dbInfo") {
            renderDbInfo(msg.info as Record<string, unknown>);
        }

        if (msg.type === "qrTextFileOpened") {
            if (typeof msg.content !== "string") {
                return;
            }

            setQrTextFileContent(msg.content);
            return;
        }
    });
}

function renderUpdateCheckResult(
    msg: InboundMessage
): void {
    const button = byId<HTMLButtonElement>("about-check-updates");
    const status = byId<HTMLElement>("about-update-status");
    const buttonLabel = button.querySelector("span:last-child");

    button.disabled = false;

    if (buttonLabel) {
        buttonLabel.textContent = "Check for Updates";
    }

    status.hidden = false;
    delete status.dataset.updateToken;
    status.classList.remove("success", "available", "error");
    status.replaceChildren();

    if (msg.status === "upToDate") {
        const updateToken = String(Date.now());

        status.dataset.updateToken = updateToken;
        status.classList.add("success");
        status.textContent = "This version is the latest.";

        window.setTimeout(() => {
            if (status.dataset.updateToken !== updateToken) {
                return;
            }

            status.hidden = true;
            status.textContent = "";
            delete status.dataset.updateToken;
            status.classList.remove("success", "available", "error");
            delete status.dataset.updateToken;
        }, 5000);

        return;
    }

    if (msg.status === "updateAvailable") {
        const latestVersion = typeof msg.latestVersion === "string" ? msg.latestVersion : "";
        const releasesUrl = typeof msg.releasesUrl === "string" ? msg.releasesUrl : "";
        const message = document.createElement("span");

        message.textContent = latestVersion ? `Update available: ${latestVersion}.` : "A new version is available.";
        status.appendChild(message);

        if (releasesUrl) {
            const separator = document.createTextNode(" ");
            const link = document.createElement("button");

            link.type = "button";
            link.className = "about-inline-link";
            link.textContent = "Open Releases";
            link.addEventListener("click", () => { vscode.postMessage({type: "openUrl", url: releasesUrl}); });

            status.appendChild(separator);
            status.appendChild(link);
        }

        status.classList.add("available");
        return;
    }

    status.classList.add("error");
    status.textContent = "Could not check for updates. Check your network connection.";
}

function renderVaultLockedState(): void {
    clearAllPrivateKeyValues();

    app.vaultLocked = true;
    app.selectedEntryId = null;
    app.privateKeyVisible = false;
    app.showEmptyValues = false;
    app.searchQuery = "";

    const search = byId<HTMLInputElement>("search");
    search.value = "";

    byId("tree").innerHTML = '<div class="empty">Vault is locked.</div>';
    byId("entries-title").textContent = "Entries";
    byId("entry-list").innerHTML = '<div class="empty">Unlock database to view secrets.</div>';
    byId("details").innerHTML = '<div class="empty">Unlock database to view details.</div>';

    const bar = byId("statusbar");
    bar.innerHTML = '<span class="item"><strong>Locked</strong></span>';

}

function renderDbInfo(info: Record<string, unknown>): void {
    const body = byId("dbinfo-body");
    body.innerHTML = "";
    const title = byId<HTMLElement>("dbinfo-title-label");

    if (typeof info.title === "string" && info.title.trim()) {
        title.textContent = info.title;
    }

    if (Array.isArray(info.rows)) {
        renderInfoRows(info.rows as unknown[], body, typeof info.entryId === "string" ? info.entryId : "", info.hasPrivateKey === true);
        return;
    }

    renderLegacyDbInfo(info, body);
}

function renderInfoRows(
    rows: unknown[],
    body: HTMLElement,
    entryId: string,
    hasPrivateKey: boolean
): void {
    const table = document.createElement("table");
    table.className = "dbinfo-table";

    for (const row of rows) {
        if (!Array.isArray(row) || row.length < 2) {
            continue;
        }

        const key = String(row[0] || "");
        const value = String(row[1] || "");
        appendInfoRow(table, key, value, entryId, hasPrivateKey);
    }

    body.appendChild(table);
}

function renderLegacyDbInfo(
    info: Record<string, unknown>,
    body: HTMLElement
): void {
    const version = String(info.version || "");

    const rows: [string, string][] = [
        ["Name", String(info.name || "(unnamed)")],
        ["Description", String(info.desc || "(empty)")],
        [version === "psafe3" ? "Format version" : "KDBX version", version],
        ["Generator", String(info.generator || "unknown")],
        ["File", String(info.filePath || "")],
        ["File size", String(info.fileSize || "0") + " bytes"],
        ["Groups", String(info.groupCount || "0")],
        ["Entries", String(info.entryCount || "0")],
        ["Recycle bin", info.recycleBinEnabled ? "enabled" : "disabled"]
    ];

    const table = document.createElement("table");
    table.className = "dbinfo-table";

    for (const [key, value] of rows) {
        appendInfoRow(table, key, value);
    }

    body.appendChild(table);
}

function appendInfoRow(
    table: HTMLTableElement,
    key: string,
    value: string,
    entryId = "",
    hasPrivateKey = false
): void {
    const tr = document.createElement("tr");
    const tdKey = document.createElement("td");

    tdKey.className = "label";
    tdKey.textContent = key;

    const tdValue = document.createElement("td");
    const wrap = document.createElement("div");

    wrap.style.display = "flex";
    wrap.style.alignItems = "center";
    wrap.style.width = "100%";
    wrap.style.gap = "8px";

    const span = document.createElement("span");
    span.style.flex = "1";
    span.style.minWidth = "0";
    span.style.whiteSpace = "pre-wrap";
    span.style.overflowWrap = "anywhere";
    span.style.wordBreak = "break-word";

    if (key === "Summary" && hasPrivateKey &&entryId) {
        const marker = " detected.";
        const markerIndex = value.indexOf(marker);

        if (markerIndex >= 0) {
            const linkText = value.slice(0, markerIndex + marker.length);
            const remainder = value.slice(markerIndex + marker.length);
            const link = document.createElement("button");

            link.type = "button";
            link.className = "details-inline-link";
            link.textContent = linkText;
            link.title = "Open the Private Key tab";

            link.addEventListener("click", () => {
                closeModal();
                app.detailsTab = "privateKey";
                app.privateKeyVisible = true;
                vscode.postMessage({type: "revealPrivateKey", entryId});
            });

            span.appendChild(link);

            if (remainder) {
                span.appendChild(document.createTextNode(remainder));
            }
        } else {
            span.textContent = value;
        }
    } else {
        span.textContent = value;
    }

    if (key === "Key size" || key === "Key Size") {
        span.title = bitsToBytesTooltip(value);
    }

    if (key === "File size" || key === "Container size" || key === "Compressed size" || key === "Uncompressed size") {
        span.title = bytesToKilobytesTooltip(value);
    }

    if (key === "Valid from") {
        span.title = formatDateDistance(value, "from");
    }

    if (key === "Valid to") {
        span.title = formatDateDistance(value, "to");
    }

    const copy = createCopyIconButton(`Copy ${key}`);
    copy.disabled = !value;

    copy.addEventListener("click", () => {
        if (!value) {
            return;
        }

        vscode.postMessage({type: "copyText", text: value});
    });

    wrap.appendChild(span);
    wrap.appendChild(copy);
    tdValue.appendChild(wrap);
    tr.appendChild(tdKey);
    tr.appendChild(tdValue);
    table.appendChild(tr);
}

function formatDateDistance(
    value: string,
    mode: "from" | "to"
): string {
    const timestamp = parseDateTimestamp(value);

    if (timestamp === undefined) {
        return "";
    }

    const difference = timestamp - Date.now();
    const days = Math.ceil(Math.abs(difference) / DAY_MILLISECONDS);
    const unit = daysUnitLabel(days);

    if (mode === "from") {
        return difference <= 0 ? `${days} ${unit} ago` : `in ${days} ${unit}`;
    }

    return difference >= 0 ? `${days} ${unit} left` : `${days} ${unit} ago`;
}
