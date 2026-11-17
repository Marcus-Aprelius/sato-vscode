import { vscode } from "../globals";
import { openDropdown } from "../contextMenu";
import { hasEncryptedArchiveEntries } from "../archiveEncryption";
import { openPasswordGenerator, openUuidGenerator } from "../generator";
import { app, getSelectedEntry,isCryptoFileView, isReadOnlyVault } from "../state";
import { isCryptoContainer, isCryptoContainerUnlocked, isOpenPgpMessage, isVeraCryptContainer } from "../crypto/containerTypes";
import { openBase64Converter, openEmptyCryptoConverter, openModal, openQrCodeGenerator, openYamlJsonConverter } from "../modals";

import type { MenuItem } from "../types";

export function openToolsMenu(
    button: HTMLElement
): void {
    const crypto = isCryptoFileView();
    const archive = app.state.vaultFormat === "archive";
    const archiveEncrypted = archive && hasEncryptedArchiveEntries(app.state.tree);
    const readOnly = isReadOnlyVault();
    const entry = getSelectedEntry();
    const cryptoContainer = isCryptoContainer(entry) && !isVeraCryptContainer(entry);
    const cryptoContainerUnlocked = isCryptoContainerUnlocked(entry);
    const openPgpMessage = isOpenPgpMessage(entry);
    const databaseActionUnavailable = crypto || readOnly;

    const items: MenuItem[] = [
        {
            label: app.vaultLocked ? "Unlock Database" : "Lock Database",

            title: crypto ? "Not available for crypto files" : readOnly
                ? "Not available for read-only vaults"
                : app.vaultLocked ? "Unlock current database" : "Lock current database",

            icon: app.vaultLocked ? "codicon-unlock" : "codicon-lock",
            iconPosition: "left",
            iconTone: app.vaultLocked ? "locked" : "unlocked",
            disabled: databaseActionUnavailable,

            action: () => {
                if (databaseActionUnavailable) {
                    return;
                }

                if (app.vaultLocked) {
                    openModal("unlock-modal");

                    return;
                }

                vscode.postMessage({type: "lock"});
            }
        },

        { sep: true },

        {
            label: openPgpMessage
                ? cryptoContainerUnlocked ? "Hide Decrypted Content" : "Decrypt Message"
                : cryptoContainerUnlocked ? "Lock Container" : "Unlock Container",

            title: openPgpMessage
                ? cryptoContainerUnlocked ? "Hide decrypted OpenPGP content" : "Decrypt current OpenPGP message"
                : cryptoContainerUnlocked ? "Lock current crypto container" : "Unlock current crypto container",

            icon: cryptoContainerUnlocked? "codicon-eye" : "codicon-eye-closed",
            iconPosition: "left",
            iconTone: cryptoContainerUnlocked ? "unlocked" : "locked",
            disabled: !cryptoContainer,

            action: () => {
                if (!entry || !cryptoContainer) {
                    return;
                }

                if (cryptoContainerUnlocked) {
                    vscode.postMessage({type: "lockCryptoContainer", entryId: entry.id});
                    return;
                }

                vscode.postMessage({type: "prepareCryptoUnlock", entryId: entry.id});
            }
        },

        { sep: true },

        { heading: "Converters" },
        { label: "Certificates Converter", title: "Open certificate, crypto file & Key converter", disabled: !crypto,

            action: () => {
                if (!crypto) {
                    return;
                }

                openEmptyCryptoConverter();
            }
        },

        { label: "Base64", title: "Encode or decode text using Base64, Base32, Base58, Ascii85, Z85, or Hex", action: openBase64Converter},
        { label: "QR Code", title: "Create a QR code from text, URL, password, or other data", action: openQrCodeGenerator },
        { label: "YAML ↔ JSON", title: "Convert between YAML and JSON", action: openYamlJsonConverter },

        { sep: true },

        { heading: "Generators" },
        { label: "Password", title: "Generate a cryptographically random password", action: openPasswordGenerator},
        { label: "UUID", title: "Generate UUIDs in various formats", action: openUuidGenerator}
    ];

    if (archiveEncrypted) {
        items.splice(2, 0,
            {
                label: app.archiveUnlocked ? "Lock Archive" : "Unlock Archive...",
                title: app.archiveUnlocked ? "Remove the archive password from memory" : "Enter the password for the current archive",
                icon: app.archiveUnlocked ? "codicon-lock" : "codicon-unlock",
                iconPosition: "left",
                iconTone: app.archiveUnlocked ? "unlocked" : "locked",

                action: () => { vscode.postMessage({type: app.archiveUnlocked ? "lockArchive" : "prepareArchiveUnlock"}); }
            },
            { sep: true }
        );
    }

    openDropdown(button, items);
}
