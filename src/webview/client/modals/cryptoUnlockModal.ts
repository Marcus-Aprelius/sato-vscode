import { vscode } from "../globals";
import { entryIndex } from "../state";
import { closeModal, openModal } from "./modalLifecycle";
import { modalState, resetCryptoUnlockState } from "./state";
import { hideMessage, maybeById, showMessage, setElementVisible } from "../dom";
import { detectKeyboardLayoutFromText, setKeyboardLayout, updateCapsLockWarning, updateKeyboardLayoutFromEvent } from "./inputHints";
import { bindPasswordVisibilityToggle, resetPasswordVisibility } from "./passwordVisibility";

const PASSWORD_INPUT_ID = "crypto-unlock-password";
const PASSWORD_TOGGLE_ID = "crypto-unlock-password-toggle";

export function openCryptoContainerUnlockModal(entryId: string): void {
    modalState.cryptoUnlockEntryId = entryId;
    modalState.openPgpPrivateKeyPath = "";

    const entry = entryIndex.get(entryId);
    modalState.cryptoUnlockRequiresPrivateKey = entry?.values?.Type === "OpenPGP Encrypted Message";

    const title = maybeById<HTMLElement>("crypto-unlock-title");
    const label = maybeById<HTMLElement>("crypto-unlock-password-label");
    const keyPath = maybeById<HTMLInputElement>("crypto-unlock-key-path");
    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);

    if (title) {
        title.textContent = modalState.cryptoUnlockRequiresPrivateKey ? "Decrypt OpenPGP Message" : "Unlock Crypto Container";
    }

    if (label) {
        label.textContent = modalState.cryptoUnlockRequiresPrivateKey ? "OpenPGP passphrase" : "Container password";
    }

    setElementVisible("crypto-unlock-key-row", modalState.cryptoUnlockRequiresPrivateKey);

    if (password) {
        password.value = "";
    }

    resetPasswordVisibility(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);

    if (keyPath) {
        const detectedPath = modalState.cryptoUnlockRequiresPrivateKey ? findOpenPgpPrivateKeyPath() : "";
        modalState.openPgpPrivateKeyPath = detectedPath;
        keyPath.value = detectedPath;
    }

    setElementVisible("crypto-unlock-capslock-warning", false);
    hideMessage("crypto-unlock-error");
    setCryptoKeyboardLayout("ENG");
    updateCryptoUnlockOkState();
    openModal("crypto-unlock-modal");

    setTimeout(() => {
        if (password) {
            password.value = "";
            password.focus();
        }

        updateCryptoUnlockOkState();
    }, 0);
}

export function closeCryptoContainerUnlockModal(): void {
    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);
    const keyPath = maybeById<HTMLInputElement>("crypto-unlock-key-path");

    if (password) {
        password.value = "";
    }

    resetPasswordVisibility(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);

    if (keyPath) {
        keyPath.value = "";
    }

    setElementVisible("crypto-unlock-capslock-warning", false);
    hideMessage("crypto-unlock-error");
    resetCryptoUnlockState();
    closeModal();
}

export function showCryptoContainerUnlockError(
    message: string
): void {
    showMessage("crypto-unlock-error", message || "Failed to unlock crypto container.");

    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);
    password?.select();
    password?.focus();
}

export function setOpenPgpPrivateKeyPath(
    entryId: string,
    filePath: string
): void {
    if (!modalState.cryptoUnlockEntryId || modalState.cryptoUnlockEntryId !== entryId) {
        return;
    }

    modalState.openPgpPrivateKeyPath = filePath;
    const input = maybeById<HTMLInputElement>("crypto-unlock-key-path");

    if (input) {
        input.value = filePath;
    }

    hideMessage("crypto-unlock-error");
    updateCryptoUnlockOkState();
}

export function submitCryptoContainerPassword(): void {
    const input = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);

    if (!input || !modalState.cryptoUnlockEntryId) {
        return;
    }

    const password = input.value;

    if (!password) {
        input.focus();
        return;
    }

    if (modalState.cryptoUnlockRequiresPrivateKey && !modalState.openPgpPrivateKeyPath) {
        showCryptoContainerUnlockError("Select an OpenPGP private key file.");
        return;
    }

    vscode.postMessage({
        type: "unlockCryptoContainer",
        entryId: modalState.cryptoUnlockEntryId,
        password,
        privateKeyPath: modalState.cryptoUnlockRequiresPrivateKey ? modalState.openPgpPrivateKeyPath : undefined
    });
}

function setCryptoKeyboardLayout(layout: string): void {
    setKeyboardLayout("crypto-unlock-layout", layout);
}

function updateCryptoUnlockInputHints(
    event: KeyboardEvent
): void {
    updateKeyboardLayoutFromEvent(event, PASSWORD_INPUT_ID, "crypto-unlock-layout");
    updateCapsLockWarning(event, "crypto-unlock-capslock-warning");
}

function updateCryptoUnlockOkState(): void {
    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);
    const ok = maybeById<HTMLButtonElement>("crypto-unlock-ok");

    if (!ok) {
        return;
    }

    const hasPassword = !!password?.value;
    const hasRequiredKey = !modalState.cryptoUnlockRequiresPrivateKey || !!modalState.openPgpPrivateKeyPath;

    ok.disabled = !hasPassword || !hasRequiredKey;
}

function findOpenPgpPrivateKeyPath(): string {
    for (const entry of entryIndex.values()) {
        if (entry.values?.Type === "OpenPGP Private Key" && entry.values["File path"]) {
            return entry.values["File path"];
        }
    }

    return "";
}

export function bindCryptoUnlockModalActions(): void {
    maybeById("crypto-unlock-cancel")?.addEventListener("click", closeCryptoContainerUnlockModal);
    maybeById("crypto-unlock-ok")?.addEventListener("click", submitCryptoContainerPassword);
    bindPasswordVisibilityToggle(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);

    maybeById("crypto-unlock-key-browse")?.addEventListener("click", () => {
        if (!modalState.cryptoUnlockEntryId) {
            return;
        }

        vscode.postMessage({type: "selectOpenPgpPrivateKey", entryId: modalState.cryptoUnlockEntryId});
    });

    const cryptoUnlockPassword = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);

    if (cryptoUnlockPassword) {
        cryptoUnlockPassword.addEventListener("keydown", (event) => {
            updateCryptoUnlockInputHints(event);

            if (event.key === "Enter") {
                submitCryptoContainerPassword();
            }

            if (event.key === "Escape") {
                closeCryptoContainerUnlockModal();
            }
        });

        cryptoUnlockPassword.addEventListener("keyup", updateCryptoUnlockInputHints);

        cryptoUnlockPassword.addEventListener("input", () => {
            const detected = detectKeyboardLayoutFromText(cryptoUnlockPassword.value);

            if (detected) {
                setCryptoKeyboardLayout(detected);
            }

            updateCryptoUnlockOkState();
        });

        cryptoUnlockPassword.addEventListener("focus", () => { setCryptoKeyboardLayout(detectKeyboardLayoutFromText(cryptoUnlockPassword.value) || "ENG"); });
    }
}
