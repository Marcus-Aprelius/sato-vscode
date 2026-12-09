import { byId } from "./dom";

export interface PasswordStrengthElements {
    containerId: string;
    barId: string;
    labelId: string;
}

interface PasswordStrengthLevel {
    pct: number;
    color: string;
    label: string;
}

const PASSWORD_STRENGTH_LEVELS: readonly PasswordStrengthLevel[] = [
    {pct: 15, color: "#d16969", label: "very weak"},
    {pct: 30, color: "#d19a66", label: "weak"},
    {pct: 50, color: "#d1c66a", label: "fair"},
    {pct: 70, color: "#a3d16a", label: "good"},
    {pct: 85, color: "#6ad189", label: "strong"},
    {pct: 100, color: "#4ec9b0", label: "very strong"}
];

export function strengthOf(password: string): {
    pct: number;
    color: string;
    label: string;
} {
    if (!password) {
        return {pct: 0, color: "#666", label: "empty"};
    }

    let score = 0;

    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (password.length >= 16) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    return PASSWORD_STRENGTH_LEVELS[Math.min(score, PASSWORD_STRENGTH_LEVELS.length - 1)
];
}

export function updatePasswordStrength(
    password: string,
    elements: PasswordStrengthElements
): void {
    const container = byId<HTMLElement>(elements.containerId);
    const bar = byId<HTMLElement>(elements.barId);
    const label = byId<HTMLElement>(elements.labelId);

    if (!password) {
        container.style.visibility = "hidden";
        bar.style.setProperty("--pct", "0%");
        bar.style.removeProperty("--color");
        label.textContent = "";
        label.style.removeProperty("color");

        return;
    }

    const strength = strengthOf(password);
    container.style.visibility = "visible";
    bar.style.setProperty("--pct", `${strength.pct}%`);
    bar.style.setProperty("--color", strength.color);

    label.textContent = strength.label;
    label.style.color = strength.color;
}
