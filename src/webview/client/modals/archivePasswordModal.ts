import { vscode } from "../globals";
import { generateWithDefaults } from "../generator";
import { closeModal, openModal } from "./modalLifecycle";
import { updatePasswordStrength } from "../passwordStrength";
import { byId, hideMessage, showMessage, setElementVisible } from "../dom";
import { bindPasswordVisibilityToggle, resetPasswordVisibility } from "./passwordVisibility";
import { detectKeyboardLayoutFromText, setKeyboardLayout, updateCapsLockWarning, updateKeyboardLayoutFromEvent } from "./inputHints";

const NEW_PASSWORD_ID = "archive-new-password";
const CONFIRM_PASSWORD_ID = "archive-confirm-password";
const NEW_PASSWORD_LAYOUT_ID = "archive-new-password-layout";
const CONFIRM_PASSWORD_LAYOUT_ID = "archive-confirm-password-layout";
const CAPS_WARNING_ID = "archive-password-capslock-warning";
const ERROR_ID = "archive-password-error";

type ArchivePasswordMode = | "set" | "change";

export function openArchivePasswordModal(mode: ArchivePasswordMode = "change"): void {
    const settingPassword = mode === "set";
    byId("archive-password-title").textContent = settingPassword ? "Set Archive Password" : "Change Archive Password";
    byId<HTMLButtonElement>("archive-password-save").textContent = settingPassword ? "Set Password" : "Change Password";

    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID);
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID);
    hideArchivePasswordError();

    newPassword.value = "";
    confirmPassword.value = "";

    resetPasswordVisibility(NEW_PASSWORD_ID, "archive-new-password-toggle");
    resetPasswordVisibility(CONFIRM_PASSWORD_ID, "archive-confirm-password-toggle");

    hideArchivePasswordError();
    setElementVisible(CAPS_WARNING_ID, false);

    setKeyboardLayout(NEW_PASSWORD_LAYOUT_ID, "ENG");
    setKeyboardLayout(CONFIRM_PASSWORD_LAYOUT_ID, "ENG");
    updateArchivePasswordStrength("");
    openModal("archive-password-modal");
    setTimeout(() => { newPassword.focus(); }, 0);
}

export function closeArchivePasswordModal(): void {
    clearArchivePasswordModal();
    closeModal();
}

export function showArchivePasswordError(
    message: string
): void {
    showMessage(ERROR_ID, message);
    byId<HTMLInputElement>(NEW_PASSWORD_ID).focus();
}

export function bindArchivePasswordModalActions(): void {
    byId("archive-password-cancel").addEventListener("click", closeArchivePasswordModal);
    byId("archive-password-save").addEventListener("click", submitArchivePasswordChange);
    byId("archive-password-generate").addEventListener("click", generateArchivePassword);

    bindPasswordVisibilityToggle(NEW_PASSWORD_ID, "archive-new-password-toggle");
    bindPasswordVisibilityToggle(CONFIRM_PASSWORD_ID, "archive-confirm-password-toggle");

    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID);
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID);
    bindPasswordInputHints(newPassword, NEW_PASSWORD_LAYOUT_ID, true);
    bindPasswordInputHints(confirmPassword, CONFIRM_PASSWORD_LAYOUT_ID, false);
}

function bindPasswordInputHints(
    input: HTMLInputElement,
    layoutId: string,
    moveToConfirmationOnEnter: boolean
): void {
    const updateInputHints = (event: KeyboardEvent): void => {
        updateKeyboardLayoutFromEvent(event, input.id, layoutId);
        updateCapsLockWarning(event, CAPS_WARNING_ID);
    };

    input.addEventListener("keydown", event => {
        updateInputHints(event);

        if (event.key === "Enter") {
            event.preventDefault();

            if (moveToConfirmationOnEnter) {
                byId<HTMLInputElement>(CONFIRM_PASSWORD_ID).focus();
            } else {
                submitArchivePasswordChange();
            }
        }

        if (event.key === "Escape") {
            event.preventDefault();
            closeArchivePasswordModal();
        }
    });

    input.addEventListener("keyup", updateInputHints);
    input.addEventListener("input", () => {
        const detected = detectKeyboardLayoutFromText(input.value);

        if (detected) {
            setKeyboardLayout(layoutId, detected);
        }

        if (input.id === NEW_PASSWORD_ID) {
            updateArchivePasswordStrength(input.value);
        }

        hideArchivePasswordError();
    });

    input.addEventListener("focus", () => { setKeyboardLayout(layoutId, detectKeyboardLayoutFromText(input.value) || "ENG"); });
    input.addEventListener("blur", () => { setElementVisible(CAPS_WARNING_ID, false); });
}

function generateArchivePassword(): void {
    const password = generateWithDefaults();
    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID);
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID);

    newPassword.value = password;
    confirmPassword.value = password;
    updateArchivePasswordStrength(password);
    hideArchivePasswordError();
    newPassword.focus();
    newPassword.select();
}

function submitArchivePasswordChange(): void {
    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID).value;
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID).value;

    if (!newPassword) {
        showArchivePasswordError("Enter a new archive password.");

        return;
    }

    if (newPassword !== confirmPassword) {
        showArchivePasswordError("Passwords do not match.");
        return;
    }

    vscode.postMessage({type: "changeArchivePassword", password: newPassword});
}

function hideArchivePasswordError(): void {
    hideMessage(ERROR_ID);
}

function clearArchivePasswordModal(): void {
    byId<HTMLInputElement>(NEW_PASSWORD_ID).value = "";
    byId<HTMLInputElement>(CONFIRM_PASSWORD_ID).value = "";

    resetPasswordVisibility(NEW_PASSWORD_ID, "archive-new-password-toggle");
    resetPasswordVisibility(CONFIRM_PASSWORD_ID, "archive-confirm-password-toggle");
    hideArchivePasswordError();

    setElementVisible(CAPS_WARNING_ID, false);
    setKeyboardLayout(NEW_PASSWORD_LAYOUT_ID, "ENG");
    setKeyboardLayout(CONFIRM_PASSWORD_LAYOUT_ID, "ENG");
    updateArchivePasswordStrength("");
}

function updateArchivePasswordStrength(
    password: string
): void {
    updatePasswordStrength(password, {
        containerId: "archive-password-strength",
        barId: "archive-password-strength-bar",
        labelId: "archive-password-strength-label"
    });
}
