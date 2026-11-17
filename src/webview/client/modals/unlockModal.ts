import { vscode } from "../globals";
import { closeModal, openModal } from "./modalLifecycle";
import { hideMessage, maybeById, setElementVisible } from "../dom";
import { bindPasswordVisibilityToggle, resetPasswordVisibility } from "./passwordVisibility";

import {
    detectKeyboardLayoutFromText,
    setKeyboardLayout as setInputKeyboardLayout,
    updateCapsLockWarning,
    updateKeyboardLayoutFromEvent
} from "./inputHints";

const PASSWORD_INPUT_ID = "unlock-password";
const PASSWORD_TOGGLE_ID = "unlock-password-toggle";

export function openUnlockModal(): void {
    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);

    if (password) {
        password.value = "";

        resetPasswordVisibility(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);
        setKeyboardLayout("ENG");
        setElementVisible("unlock-capslock-warning", false);
    }

    hideMessage("unlock-error");
    openModal("unlock-modal");

    setTimeout(() => { maybeById<HTMLInputElement>(PASSWORD_INPUT_ID)?.focus(); }, 0);
}

export function closeUnlockModal(): void {
    const password = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID);

    if (password) {
        password.value = "";
    }

    resetPasswordVisibility(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);
    hideMessage("unlock-error");
    closeModal();
}

export function submitUnlockPassword(): void {
    const input = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID)

    if (!input) {
        return;
    }

    const password = input.value;

    if (!password) {
        input.focus();
        return;
    }

    vscode.postMessage({type: "unlockWithPassword", password});
}

export function setKeyboardLayout(layout: string): void {
    setInputKeyboardLayout("unlock-layout", layout);
}

function updateUnlockInputHints(event: KeyboardEvent): void {
    updateKeyboardLayoutFromEvent(event, PASSWORD_INPUT_ID, "unlock-layout");
    updateCapsLockWarning(event, "unlock-capslock-warning");
}

export function bindUnlockModalActions(): void {
    maybeById("unlock-cancel")?.addEventListener("click", closeUnlockModal);
    maybeById("unlock-ok")?.addEventListener("click", submitUnlockPassword);
    bindPasswordVisibilityToggle(PASSWORD_INPUT_ID, PASSWORD_TOGGLE_ID);

    const unlockPassword = maybeById<HTMLInputElement>(PASSWORD_INPUT_ID)

    if (unlockPassword) {
        unlockPassword.addEventListener("keydown", (event) => { updateUnlockInputHints(event);

            if (event.key === "Enter") {
                submitUnlockPassword();
            }

            if (event.key === "Escape") {
                closeUnlockModal();
            }
        });

        unlockPassword.addEventListener("keyup", updateUnlockInputHints);
        unlockPassword.addEventListener("input", () => { const detected = detectKeyboardLayoutFromText(unlockPassword.value);

            if (detected) {
                setKeyboardLayout(detected);
            }
        });

        unlockPassword.addEventListener("focus", () => { setKeyboardLayout(detectKeyboardLayoutFromText(unlockPassword.value) || "ENG"); });
    }
}
   