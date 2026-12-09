import { showMenu } from "./menu";
import { vscode } from "../globals";
import { renderDetails } from "../details";
import { isPasswordEditablePrivateKey } from "../privateKeySupport";
import { openEntryModal, openPrivateKeyPasswordModal } from "../modals";
import { app, entryIndex, isReadOnlyVault, parentGroupOf } from "../state";
import { hasArchiveInfoTab, hasArchivePreviewTab } from "../details/archivePreviewSupport";

import type { MenuItem } from "../types";

export function openEntryMenu(
    x: number,
    y: number,
    entryId: string
): void {
    if (app.vaultLocked) {
        return;
    }

    const entry = entryIndex.get(entryId);

    if (entry && entry.readOnly) {
        if (app.state.vaultFormat === "archive") {
            const parentGroupId = parentGroupOf.get(entryId) || "archive-root";
            const selectedArchive = app.state.archives?.find(archive => archive.filePath === app.state.selectedArchivePath);
            const archiveEditable = selectedArchive?.editable === true && selectedArchive.backup !== true;

            const items: MenuItem[] = [
                { label: "Extract File to...", action: () => { vscode.postMessage({type: "extractArchiveEntry", entryId}); }},
                { label: "Extract all to...", action: () => { vscode.postMessage({type: "extractArchiveAll"}); }}
            ];

            if (archiveEditable) {
                items.push(
                    { sep: true },
                    { label: "Add File...", action: () => { vscode.postMessage({type: "addArchiveFile", groupId: parentGroupId}); }},
                    { label: "Delete File...", action: () => { vscode.postMessage({type: "deleteArchiveEntry", entryId}); }}
                );
            }

            const detailsItems: MenuItem[] = [];

            if (hasArchiveInfoTab(entry)) {
                detailsItems.push({label: "Information", action: () => { openDetailsTab("info"); }});
            }

            if (hasArchivePreviewTab(entry)) {
                detailsItems.push({ label: "Preview", action: () => { openDetailsTab("preview"); } });
            }

            detailsItems.push({label: "CLI Commands", action: () => { openDetailsTab("cli"); } });

            if (detailsItems.length > 0) {
                items.push({sep: true}, ...detailsItems);
            }

            showMenu(x, y, items);
            return;
        }

        const vcardContact = entry.values?.Type === "vCard Contact";

        if (vcardContact) {
            const items: MenuItem[] = [];

            if (entry.values?.Summary) {
                items.push({ label: "Copy Summary", action: () => { vscode.postMessage({type: "copyText", text: entry.values?.Summary || ""}); } });
            }

            if (entry.values?.["File path"]) {
                items.push({ label: "Copy File Path", action: () => { vscode.postMessage({type: "copyText", text: entry.values?.["File path"] || ""}); } });
            }

            items.push(
                { sep: true },
                { label: "Properties", action: () => { openDetailsTab("info"); }},
                { label: "Show Preview", action: () => { openDetailsTab("preview"); }},
                { label: "CLI Command", action: () => { openDetailsTab("cli"); }}
            );

            showMenu(x, y, items);
            return;
        }

        const items: MenuItem[] = [];

        if (isPasswordEditablePrivateKey(entry)) {
            const encryption = (entry.values?.Encryption || "").trim().toLowerCase();
            const summary = entry.values?.Summary || "";

            const encrypted = entry.values?.Status === "Locked" || (entry.values?.Protection || "").toLowerCase().includes("password") ||
                (encryption !== "" && encryption !== "none") || (/\bencrypted\b/i.test(summary) && !/\bunencrypted\b/i.test(summary));

            const keyStore = entry.values?.Type === "Java KeyStore" || entry.values?.Type === "Java Cryptography Extension KeyStore";
            const ageFile = entry.values?.Type === "age Encrypted File";

            const luksContainer = entry.values?.Type === "LUKS Encrypted Container" ||
                entry.values?.Type === "LUKS1 Encrypted Container" || entry.values?.Type === "LUKS2 Encrypted Container";

            if (ageFile || luksContainer) {
                items.push(
                    { label: "Change Password...", action: () => { vscode.postMessage({type: "preparePrivateKeyPasswordChange", entryId}); }},
                    { sep: true }
                );
            } else if (encrypted) {
                items.push({ label: "Change Password...", action: () => { vscode.postMessage({type: "preparePrivateKeyPasswordChange", entryId}); } });

                if (!keyStore) {
                    items.push({ label: "Remove Password...", action: () => { openPrivateKeyPasswordModal(entryId, "remove"); } });
                }

                items.push({sep: true});
            } else if (!keyStore) {
                items.push(
                    { label: "Set Password...", action: () => { vscode.postMessage({type: "preparePrivateKeyPasswordChange", entryId}); }},
                    { sep: true }
                );
            }
        }

        if (entry.values?.Summary) {
            items.push({ label: "Copy Summary", action: () => { vscode.postMessage({type: "copyText", text: entry.values?.Summary || ""}); } });
        }

        if (entry.values?.["File path"]) {
            items.push({ label: "Copy File Path", action: () => { vscode.postMessage({type: "copyText", text: entry.values?.["File path"] || ""}); } });
        }

        if (items.length > 0) {
            items.push({ sep: true });
        }

        if (entry.values?.["File path"]) {
            items.push({ label: "CLI Commands", action: () => { openDetailsTab("cli"); } });
        }

        items.push({ label: "Properties", action: () => { openDetailsTab("info"); } });

        showMenu(x, y, items);
        return;
    }

    if (entry && isReadOnlyVault()) {
        showMenu(x, y, [
            { label: "Copy Username", disabled: !entry.username, action: () => { vscode.postMessage({type: "copySecret", entryId, field: "UserName"}); }},
            { label: "Copy Password", disabled: !entry.hasPassword, action: () => { vscode.postMessage({type: "copySecret", entryId, field: "Password"}); }},
            { label: "Copy URL", disabled: !entry.url, action: () => { vscode.postMessage({type: "copySecret", entryId, field: "URL"}); }},
            { label: "Copy Notes", disabled: !entry.notes, action: () => { vscode.postMessage({type: "copySecret", entryId, field: "Notes"}); }}
        ]);

        return;
    }

    showMenu(x, y, [
        { label: "Copy Username", action: () => { vscode.postMessage({type: "copySecret", entryId, field: "UserName"}); }},
        { label: "Copy Password", action: () => { vscode.postMessage({type: "copySecret", entryId, field: "Password"}); }},
        { label: "Copy URL", action: () => { vscode.postMessage({type: "copySecret", entryId, field: "URL"}); }},
        { sep: true },
        { label: "Edit Entry", action: () => { openEntryModal(entryId); }},
        { label: "Duplicate Entry", action: () => { vscode.postMessage({type: "duplicateEntry", entryId}); }},
        { label: "Delete Entry", action: () => { vscode.postMessage({type: "deleteEntry", entryId}); }}
    ]);
}

function openDetailsTab(
    tab: "info" | "preview" | "cli"
): void {
    if (app.detailsTab === tab) {
        return;
    }

    app.detailsTab = tab;
    renderDetails();
}
