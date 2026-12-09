import { app } from "./state";
import { vscode } from "./globals";
import { applyTheme } from "./theme";
import { byId, setElementVisible } from "./dom";
import { openModal, closeModal } from "./modals";

let themeBeforeSettings = app.settings.theme || "vscode";

export function openSettingsModal(): void {
    byId<HTMLInputElement>("s-autolock").value = String(app.settings.autoLockTimeout || 0);
    byId<HTMLInputElement>("s-clipclear").value = String(app.settings.clipboardClearTimeout || 0);
    byId<HTMLInputElement>("s-genlen").value = String(app.settings.passwordGeneratorLength || 20);
    byId<HTMLSelectElement>("s-default-uuid-type").value = app.settings.defaultUuidType || "v4";
    byId<HTMLInputElement>("s-confirmdel").checked = !!app.settings.confirmBeforeDelete;
    byId<HTMLInputElement>("s-showpw").checked = !!app.settings.showPasswordsByDefault;
    byId<HTMLInputElement>("s-showempty").checked = !!app.settings.showEmptyValuesByDefault;
    byId<HTMLInputElement>("s-showstatus").checked = app.settings.showStatusBar !== false;
    byId<HTMLInputElement>("s-archive-backups").checked = app.settings.createArchiveBackups === true;

    themeBeforeSettings = app.settings.theme || "vscode";
    byId<HTMLSelectElement>("s-theme").value = app.settings.theme || "vscode";
    byId<HTMLSelectElement>("s-base64-default-format").value = app.settings.base64DefaultFormat || "base64url";
    byId<HTMLSelectElement>("s-yaml-json-indentation").value = app.settings.yamlJsonIndentation || "spaces-2";
    byId<HTMLSelectElement>("s-base64-default-operation").value = app.settings.base64DefaultOperation || "encode";
    byId<HTMLSelectElement>("s-yaml-json-default-operation").value = app.settings.yamlJsonDefaultOperation || "yaml-to-json";

    setSettingsTab("general");
    openModal("settings-modal");
}

export function bindSettingsActions(): void {
    byId("s-cancel").addEventListener("click", () => { applyTheme(themeBeforeSettings); closeModal(); });
    byId("settings-header-close").addEventListener("click", closeModal);

    byId("s-save").addEventListener("click", () => {
        const next = {
            ...app.settings,
            autoLockTimeout: Math.max(0, Math.min(240, parseInt(byId<HTMLInputElement>("s-autolock").value, 10) || 0)),
            clipboardClearTimeout: Math.max(0, Math.min(600, parseInt(byId<HTMLInputElement>("s-clipclear").value, 10) || 0)),
            passwordGeneratorLength: Math.max(4, Math.min(128, parseInt(byId<HTMLInputElement>("s-genlen").value, 10) || 20)),
            defaultUuidType: byId<HTMLSelectElement>("s-default-uuid-type").value as | "nil" | "max" | "v1" | "v3" | "v4" | "v5" | "v6" | "v7" | "v8",
            confirmBeforeDelete: byId<HTMLInputElement>("s-confirmdel").checked,
            showPasswordsByDefault: byId<HTMLInputElement>("s-showpw").checked,
            showEmptyValuesByDefault: byId<HTMLInputElement>("s-showempty").checked,
            showStatusBar: byId<HTMLInputElement>("s-showstatus").checked,
            createArchiveBackups: byId<HTMLInputElement>("s-archive-backups").checked,
            base64DefaultFormat: byId<HTMLSelectElement>("s-base64-default-format").value as | "base64url" | "base64" | "base64-mime" | "base32" | "base32hex" | "base32-crockford" | "base58-bitcoin" | "ascii85" | "z85" | "hex",
            yamlJsonIndentation: byId<HTMLSelectElement>("s-yaml-json-indentation").value as | "spaces-2" | "spaces-4" | "tabs",
            base64DefaultOperation: byId<HTMLSelectElement>("s-base64-default-operation").value as | "encode" | "decode",
            yamlJsonDefaultOperation: byId<HTMLSelectElement>("s-yaml-json-default-operation").value as | "yaml-to-json" | "json-to-yaml",
            theme: byId<HTMLSelectElement>("s-theme").value as | "vscode" | "dark" | "gray" | "light"
        };

        app.settings = next;
        vscode.postMessage({type: "updateSettings", settings: next });

        closeModal();
    });

    byId("settings-tab-general").addEventListener("click", () => { setSettingsTab("general"); });
    byId("settings-tab-password-generator").addEventListener("click",() => { setSettingsTab("passwordGenerator"); });
    byId("settings-tab-converter").addEventListener("click", () => { setSettingsTab("converter"); });
    byId<HTMLSelectElement>("s-theme").addEventListener("change", (event) => {
        const select = event.target as HTMLSelectElement; applyTheme(select.value as | "vscode" | "dark" | "gray" | "light");
    });
}

type SettingsTab = | "general" | "passwordGenerator" | "converter";

function setSettingsTab(
    tab: SettingsTab
): void {
    const generalTab = byId<HTMLButtonElement>("settings-tab-general");
    const generatorTab = byId<HTMLButtonElement>("settings-tab-password-generator");
    const converterTab = byId<HTMLButtonElement>("settings-tab-converter");

    const showGeneral = tab === "general";
    const showGenerator = tab === "passwordGenerator";
    const showConverter = tab === "converter";

    generalTab.classList.toggle("active", showGeneral);
    generatorTab.classList.toggle("active", showGenerator);
    converterTab.classList.toggle("active", showConverter);

    setElementVisible("settings-content-general", showGeneral);
    setElementVisible("settings-content-password-generator", showGenerator);
    setElementVisible("settings-content-converter", showConverter);
}
