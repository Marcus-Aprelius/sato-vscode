import { vscode } from "../globals";
import { generateWithDefaults } from "../generator";
import { closeModal, openModal } from "./modalLifecycle";
import { updatePasswordStrength } from "../passwordStrength";
import { byId, hideMessage, showMessage, setElementVisible } from "../dom";
import { bindPasswordVisibilityToggle, resetPasswordVisibility } from "./passwordVisibility";
import { detectKeyboardLayoutFromText, setKeyboardLayout, updateCapsLockWarning, updateKeyboardLayoutFromEvent} from "./inputHints";

type PrivateKeyPasswordMode = | "set" | "change" | "remove";

const CURRENT_PASSWORD_ID = "private-key-current-password";
const NEW_PASSWORD_ID = "private-key-new-password";
const CONFIRM_PASSWORD_ID = "private-key-confirm-password";
const CAPS_WARNING_ID = "private-key-password-capslock-warning";
const ERROR_ID = "private-key-password-error";

let activeEntryId = "";
let activeMode: PrivateKeyPasswordMode = "change";

export function openPrivateKeyPasswordModal(
    entryId: string,
    mode: PrivateKeyPasswordMode
): void {
    activeEntryId = entryId;
    activeMode = mode;

    clearPrivateKeyPasswordFields();

    const title = byId<HTMLElement>("private-key-password-title");
    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID);
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID);
    const saveButton = byId<HTMLButtonElement>("private-key-password-save");
    const settingPassword = mode === "set";
    const removingPassword = mode === "remove";

    title.textContent = settingPassword ? "Set Private Key Password" : removingPassword ? "Remove Private Key Password" : "Change Private Key Password";
    saveButton.textContent = settingPassword ? "Set Password" : removingPassword ? "Remove Password" : "Change Password";
    setElementVisible("private-key-current-password-row", !settingPassword);

    const newPasswordRows = [newPassword.closest("label"), confirmPassword.closest("label")];

    for (const row of newPasswordRows) {
        if (row instanceof HTMLElement) {
            row.style.display = removingPassword ? "none" : "";
        }
    }

    setElementVisible("private-key-password-strength-row", !removingPassword);
    openModal("private-key-password-modal");

    setTimeout(() => {
        if (settingPassword) {
            newPassword.focus();
        } else {
            byId<HTMLInputElement>(CURRENT_PASSWORD_ID).focus();
        }
    }, 0);
}

export function closePrivateKeyPasswordModal(): void {
    clearPrivateKeyPasswordFields();

    activeEntryId = "";
    activeMode = "change";

    closeModal();
}

export function showPrivateKeyPasswordError(
    message: string
): void {
    showMessage(ERROR_ID, message);
}

export function bindPrivateKeyPasswordModalActions(): void {
    byId("private-key-password-cancel").addEventListener("click", closePrivateKeyPasswordModal);
    byId("private-key-password-save").addEventListener("click", submitPrivateKeyPasswordChange);
    byId("private-key-password-generate").addEventListener("click", generatePrivateKeyPassword);

    bindPasswordVisibilityToggle(CURRENT_PASSWORD_ID, "private-key-current-password-toggle");
    bindPasswordVisibilityToggle(NEW_PASSWORD_ID, "private-key-new-password-toggle");
    bindPasswordVisibilityToggle(CONFIRM_PASSWORD_ID, "private-key-confirm-password-toggle");

    bindPasswordInput(CURRENT_PASSWORD_ID, "private-key-current-password-layout");
    bindPasswordInput(NEW_PASSWORD_ID, "private-key-new-password-layout");
    bindPasswordInput(CONFIRM_PASSWORD_ID, "private-key-confirm-password-layout");
}

function bindPasswordInput(
    inputId: string,
    layoutId: string
): void {
    const input = byId<HTMLInputElement>(inputId);

    const updateHints = (event: KeyboardEvent): void => {
        updateKeyboardLayoutFromEvent(event, inputId, layoutId);
        updateCapsLockWarning(event, CAPS_WARNING_ID);
    };

    input.addEventListener("keydown", event => {
        updateHints(event);

        if (event.key === "Escape") {
            event.preventDefault();
            closePrivateKeyPasswordModal();
            return;
        }

        if (event.key === "Enter") {
            event.preventDefault();

            if (inputId === CURRENT_PASSWORD_ID) {
                byId<HTMLInputElement>(NEW_PASSWORD_ID).focus();
                return;
            }

            if (inputId === NEW_PASSWORD_ID) {
                byId<HTMLInputElement>(CONFIRM_PASSWORD_ID).focus();
                return;
            }

            submitPrivateKeyPasswordChange();
        }
    });

    input.addEventListener("keyup", updateHints);

    input.addEventListener("input", () => {
        const detected = detectKeyboardLayoutFromText(input.value);

        if (detected) {
            setKeyboardLayout(layoutId, detected);
        }

        if (inputId === NEW_PASSWORD_ID) {
            updatePrivateKeyPasswordStrength(input.value);
        }

        hideError();
    });

    input.addEventListener("focus", () => { setKeyboardLayout(layoutId, detectKeyboardLayoutFromText(input.value) || "ENG"); });
    input.addEventListener("blur", () => { setElementVisible( CAPS_WARNING_ID, false); });
}

function submitPrivateKeyPasswordChange(): void {
    if (!activeEntryId) {
        return;
    }

    const currentPassword = byId<HTMLInputElement>(CURRENT_PASSWORD_ID).value;

    if (activeMode === "remove") {
        if (!currentPassword) {
            showPrivateKeyPasswordError("Enter the current private key password.");
            return;
        }

        vscode.postMessage({type: "deletePrivateKeyPassword", entryId: activeEntryId, currentPassword});
        return;
    }

    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID).value;
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID).value;

    if (activeMode === "change" && !currentPassword) {
        showPrivateKeyPasswordError("Enter the current private key password.");
        return;
    }

    if (!newPassword) {
        showPrivateKeyPasswordError("Enter a new private key password.");
        return;
    }

    if (newPassword !== confirmPassword) {
        showPrivateKeyPasswordError("Passwords do not match.");
        return;
    }

    vscode.postMessage({type: "changePrivateKeyPassword", entryId: activeEntryId, currentPassword, newPassword});
}

function generatePrivateKeyPassword(): void {
    const password = generateWithDefaults();
    const newPassword = byId<HTMLInputElement>(NEW_PASSWORD_ID);
    const confirmPassword = byId<HTMLInputElement>(CONFIRM_PASSWORD_ID);

    newPassword.value = password;
    confirmPassword.value = password;

    updatePrivateKeyPasswordStrength(password);
    hideError();

    newPassword.focus();
    newPassword.select();
}

function updatePrivateKeyPasswordStrength(
    password: string
): void {
    updatePasswordStrength(password, {
        containerId: "private-key-password-strength",
        barId: "private-key-password-strength-bar",
        labelId: "private-key-password-strength-label"
    });
}

function clearPrivateKeyPasswordFields(): void {
    const fields = [
        { inputId: CURRENT_PASSWORD_ID, layoutId: "private-key-current-password-layout", toggleId: "private-key-current-password-toggle"},
        { inputId: NEW_PASSWORD_ID, layoutId: "private-key-new-password-layout", toggleId: "private-key-new-password-toggle" },
        { inputId: CONFIRM_PASSWORD_ID, layoutId: "private-key-confirm-password-layout", toggleId: "private-key-confirm-password-toggle" }
    ];

    for (const field of fields) {
        byId<HTMLInputElement>(field.inputId).value = "";
        resetPasswordVisibility(field.inputId, field.toggleId);
        setKeyboardLayout(field.layoutId, "ENG");
    }

    byId<HTMLElement>(CAPS_WARNING_ID).style.display = "none";
    setElementVisible("private-key-password-strength-row", true);

    updatePrivateKeyPasswordStrength("");
    hideError();
}

function hideError(): void {
    hideMessage(ERROR_ID);
}
