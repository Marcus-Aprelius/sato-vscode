import { byId } from "../dom";

export function setPasswordVisibility(
    inputId: string,
    buttonId: string,
    visible: boolean
): void {
    const input = byId<HTMLInputElement>(inputId);
    const button = byId<HTMLButtonElement>(buttonId);
    const icon = button.querySelector<HTMLElement>(".codicon");
    const label = visible ? "Hide password" : "Show password";

    input.type = visible ? "text" : "password";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(visible));

    if (icon) {
        icon.className = visible ? "codicon codicon-eye-closed" : "codicon codicon-eye";
    }
}

export function togglePasswordVisibility(
    inputId: string,
    buttonId: string
): void {
    const input = byId<HTMLInputElement>(inputId);
    const visible = input.type === "password";

    setPasswordVisibility(inputId, buttonId, visible);

    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
}

export function resetPasswordVisibility(
    inputId: string,
    buttonId: string
): void {
    setPasswordVisibility(inputId, buttonId, false);
}

export function bindPasswordVisibilityToggle(
    inputId: string,
    buttonId: string
): void {
    byId<HTMLButtonElement>(buttonId).addEventListener("click", () => { togglePasswordVisibility(inputId, buttonId); });
}
