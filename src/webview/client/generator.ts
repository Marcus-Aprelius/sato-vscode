import { app } from "./state";
import { vscode } from "./globals";
import { v3 as uuidV3, v5 as uuidV5 } from "uuid";
import { updatePasswordStrength } from "./passwordStrength";
import { closeModal, openModal, openQrCodeGeneratorWithValue } from "./modals";
import { byId, hideMessage, maybeById, showMessage, setElementVisible } from "./dom";

interface GeneratorOptions {
    length: number;
    upper: boolean;
    lower: boolean;
    digits: boolean;
    symbols: boolean;
}

type GeneratorTab = "password" | "uuid";
type UuidType = | "nil" | "max" | "v1" | "v3" | "v4" | "v5" | "v6" | "v7" | "v8";
type UuidNamespace = | "dns" | "url" | "oid" | "x500" | "custom";
const UUID_NIL = "00000000-0000-0000-0000-000000000000";
const UUID_MAX = "ffffffff-ffff-ffff-ffff-ffffffffffff";

const UUID_NAMESPACES: Record<Exclude<UuidNamespace, "custom">, string> = {
    dns: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    url: "6ba7b811-9dad-11d1-80b4-00c04fd430c8",
    oid: "6ba7b812-9dad-11d1-80b4-00c04fd430c8",
    x500: "6ba7b814-9dad-11d1-80b4-00c04fd430c8"
};

let activeGeneratorTab: GeneratorTab = "password";

export function updateEntryStrength(): void {
    const password = maybeById<HTMLInputElement>("ef-password");

    if (!password) {
        return;
    }

    updatePasswordStrength(password.value, {
        containerId: "ef-strength",
        barId: "ef-strength-bar",
        labelId: "ef-strength-label"
    });
}

function currentGenOptions(): GeneratorOptions {
    return {
        length: parseInt(byId<HTMLInputElement>("gen-length").value, 10),
        upper: byId<HTMLInputElement>("gen-upper").checked,
        lower: byId<HTMLInputElement>("gen-lower").checked,
        digits: byId<HTMLInputElement>("gen-digits").checked,
        symbols: byId<HTMLInputElement>("gen-symbols").checked
    };
}

function generatePassword(options: GeneratorOptions): string {
    let alphabet = "";

    if (options.upper) alphabet += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (options.lower) alphabet += "abcdefghijklmnopqrstuvwxyz";
    if (options.digits) alphabet += "0123456789";
    if (options.symbols) alphabet += "!@#$%^&*()-_=+[]{};:,.<>?/|~";

    if (!alphabet) {
        alphabet = "abcdefghijklmnopqrstuvwxyz";
    }

    const length = Math.max(1, Math.min(128, options.length | 0));
    const buffer = new Uint32Array(length);

    crypto.getRandomValues(buffer);

    let output = "";

    for (let i = 0; i < length; i++) {
        output += alphabet.charAt(buffer[i] % alphabet.length);
    }

    return output;
}

export function generateWithDefaults(): string {
    const length = app.settings?.passwordGeneratorLength || 20;

    return generatePassword({
        length,
        upper: true,
        lower: true,
        digits: true,
        symbols: true
    });
}

function regenGen(): void {
    const password = generatePassword(currentGenOptions());
    byId<HTMLInputElement>("gen-output").value = password;
    setPasswordResultAvailable(password.length > 0);

    updatePasswordStrength(password, {
        containerId: "gen-strength",
        barId: "gen-strength-bar",
        labelId: "gen-strength-label"
    });
}

export function bindGeneratorActions(): void {
    byId<HTMLInputElement>("gen-length").addEventListener( "input", () => {
        const lengthInput = byId<HTMLInputElement>("gen-length");
        byId("gen-length-val").textContent = lengthInput.value;
        regenGen();
    });

    document.querySelectorAll("#gen-upper, #gen-lower, #gen-digits, #gen-symbols").forEach(element => {element.addEventListener("change", regenGen);});

    byId("generator-tab-password").addEventListener("click", () => { setGeneratorTab("password"); });

    byId("generator-tab-uuid").addEventListener("click", () => {
        if (activeGeneratorTab !== "uuid") {
            clearUuidGenerator();
        }

        setGeneratorTab("uuid");
    });

    byId("gen-regen").addEventListener("click", regenGen);
    byId("gen-close").addEventListener("click", closeModal);
    byId("gen-header-close").addEventListener("click", closeModal);

    byId("gen-show-qr").addEventListener("click", () => {
        const password = byId<HTMLInputElement>("gen-output").value;

        if (!password) {
            return;
        }

        openQrCodeGeneratorWithValue(password);
    });

    byId("gen-copy").addEventListener("click", () => {
        const password = byId<HTMLInputElement>("gen-output").value;

        if (!password) {
            return;
        }

        vscode.postMessage({type: "copyText", text: password});
    });

    byId("uuid-type").addEventListener("change", () => { updateUuidInterface(); clearUuidResult(); });
    byId("uuid-count").addEventListener("change", () => { normalizeUuidCount(); clearUuidResult(); });
    byId("uuid-namespace").addEventListener("change", () => { updateUuidInterface(); clearUuidResult(); });
    byId("uuid-custom-namespace").addEventListener("input", clearUuidResult);
    byId("uuid-name").addEventListener("input", clearUuidResult);
    byId("uuid-regenerate").addEventListener("click", () => { void regenerateUuids(); });

    byId("uuid-show-qr").addEventListener("click", () => {
        const output = byId<HTMLTextAreaElement>("uuid-output").value.trim();

        if (!output) {
            return;
        }

        openQrCodeGeneratorWithValue(output);
    });

    byId("uuid-copy").addEventListener("click", () => {
        const output = byId<HTMLTextAreaElement>("uuid-output").value;

        if (!output) {
            return;
        }

        vscode.postMessage({type: "copyText", text: output});
    });

    byId("uuid-save-txt").addEventListener("click", () => {
        const output =byId<HTMLTextAreaElement>("uuid-output").value.trim();

        if (!output) {
            return;
        }

        vscode.postMessage({type: "saveUuidTextFile", content: `${output}\n`});
    });
}

function updateUuidInterface(): void {
    const type = byId<HTMLSelectElement>("uuid-type").value as UuidType;
    const namespace = byId<HTMLSelectElement>("uuid-namespace").value as UuidNamespace;
    const nameBased = type === "v3" || type === "v5";

    setElementVisible("uuid-namespace-name-row", nameBased);
    setElementVisible("uuid-custom-namespace-row", nameBased && namespace === "custom");
}

function normalizeUuidCount(): number {
    const input = byId<HTMLInputElement>("uuid-count");
    const count = Math.min(100, Math.max(1, Number.parseInt(input.value, 10) || 1));

    input.value = String(count);
    return count;
}

function setUuidResultAvailable(available: boolean): void {
    const copyButton = byId<HTMLButtonElement>("uuid-copy");
    const showQrButton = byId<HTMLButtonElement>("uuid-show-qr");
    const saveButton = byId<HTMLButtonElement>("uuid-save-txt");

    copyButton.disabled = !available;
    showQrButton.disabled = !available;
    saveButton.disabled = !available;
    showQrButton.classList.toggle("primary", available);
}

function clearUuidResult(): void {
    byId<HTMLTextAreaElement>("uuid-output").value = "";
    setUuidResultAvailable(false);
    clearUuidError();
}

function clearUuidGenerator(): void {
    const configuredType = app.settings?.defaultUuidType || "v4";

    byId<HTMLSelectElement>("uuid-type").value = configuredType;
    byId<HTMLInputElement>("uuid-count").value = "1";
    byId<HTMLInputElement>("uuid-name").value = "";
    byId<HTMLInputElement>("uuid-custom-namespace").value = "";

    clearUuidResult();
    updateUuidInterface();
}

async function regenerateUuids(): Promise<void> {
    const output = byId<HTMLTextAreaElement>("uuid-output");
    const type = byId<HTMLSelectElement>("uuid-type").value as UuidType;
    const count = normalizeUuidCount();

    clearUuidError();

    try {
        const values: string[] = [];

        for (let index = 0; index < count; index += 1) {
            values.push(await generateUuid(type));
        }

        output.value = values.join("\n");
        setUuidResultAvailable(values.length > 0);

    } catch (error) {
        output.value = "";
        setUuidResultAvailable(false);
        showUuidError(error instanceof Error ? error.message : "Failed to generate UUIDs.");
    }
}

async function generateUuid(
    type: UuidType
): Promise<string> {
    switch (type) {
        case "nil":
            return UUID_NIL;

        case "max":
            return UUID_MAX;

        case "v1":
            return generateUuidV1();

        case "v3":
            return generateNameBasedUuid(3);

        case "v4":
            return generateUuidV4();

        case "v5":
            return generateNameBasedUuid(5);

        case "v6":
            return generateUuidV6();

        case "v7":
            return generateUuidV7();

        case "v8":
            return generateUuidV8();

    }
}

export function openPasswordGenerator(): void {
    setGeneratorTab("password");
    openModal("gen-modal");
}

export function openUuidGenerator(): void {
    clearUuidGenerator();
    setGeneratorTab("uuid");
    openModal("gen-modal");
}

function setGeneratorTab(
    tab: GeneratorTab
): void {
    activeGeneratorTab = tab;

    const passwordTab = byId<HTMLButtonElement>("generator-tab-password");
    const uuidTab = byId<HTMLButtonElement>("generator-tab-uuid");
    const passwordActive = tab === "password";

    passwordTab.classList.toggle("active", passwordActive);
    uuidTab.classList.toggle("active", !passwordActive);

    setElementVisible("generator-password-content", passwordActive);
    setElementVisible("generator-uuid-content", !passwordActive);
    setElementVisible("password-generator-actions", passwordActive);
    setElementVisible("uuid-generator-actions", !passwordActive);

    if (passwordActive) {
        clearPasswordGenerator();
        setTimeout(() => { byId<HTMLInputElement>("gen-output").focus(); }, 0);

        return;
    }

    updateUuidInterface();
    setTimeout(() => { byId<HTMLSelectElement>("uuid-type").focus(); }, 0);
}

function generateUuidV4(): string {
    const bytes = randomBytes(16);

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    return formatUuid(bytes);
}

function generateUuidV7(): string {
    const bytes = randomBytes(16);
    let timestamp = Date.now();

    for (let index = 5; index >= 0; index -= 1) {
        bytes[index] = timestamp & 0xff;
        timestamp = Math.floor(timestamp / 256);
    }

    bytes[6] = (bytes[6] & 0x0f) | 0x70;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    return formatUuid(bytes);
}

function generateUuidV8(): string {
    const bytes = randomBytes(16);

    bytes[6] = (bytes[6] & 0x0f) | 0x80;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    return formatUuid(bytes);
}

function generateUuidV1(): string {
    const timestamp = BigInt(Date.now()) * 10000n + 0x01b21dd213814000n;
    const bytes = new Uint8Array(16);
    const random = randomBytes(8);
    const timeLow = Number(timestamp & 0xffffffffn);
    const timeMid = Number((timestamp >> 32n) & 0xffffn);
    const timeHigh = Number((timestamp >> 48n) & 0x0fffn);

    bytes[0] = timeLow >>> 24;
    bytes[1] = timeLow >>> 16;
    bytes[2] = timeLow >>> 8;
    bytes[3] = timeLow;
    bytes[4] = timeMid >>> 8;
    bytes[5] = timeMid;
    bytes[6] = (timeHigh >>> 8) | 0x10;
    bytes[7] = timeHigh;

    const clockSequence = ((random[0] << 8) | random[1]) & 0x3fff;

    bytes[8] = ((clockSequence >>> 8) & 0x3f) | 0x80;
    bytes[9] = clockSequence & 0xff;
    bytes.set(random.slice(2, 8), 10);
    bytes[10] |= 0x01;  // Mark the random node as multicast, so it is not mistaken for a hardware MAC address.

    return formatUuid(bytes);
}

function generateUuidV6(): string {
    const timestamp = BigInt(Date.now()) * 10000n + 0x01b21dd213814000n;
    const bytes = new Uint8Array(16);
    const random = randomBytes(8);
    const high32 = Number((timestamp >> 28n) & 0xffffffffn);
    const middle16 = Number((timestamp >> 12n) & 0xffffn);
    const low12 = Number(timestamp & 0xfffn);

    bytes[0] = high32 >>> 24;
    bytes[1] = high32 >>> 16;
    bytes[2] = high32 >>> 8;
    bytes[3] = high32;
    bytes[4] = middle16 >>> 8;
    bytes[5] = middle16;
    bytes[6] = 0x60 | (low12 >>> 8);
    bytes[7] = low12;

    const clockSequence = ((random[0] << 8) | random[1]) & 0x3fff;

    bytes[8] = ((clockSequence >>> 8) & 0x3f) | 0x80;
    bytes[9] = clockSequence & 0xff;
    bytes.set(random.slice(2, 8), 10);
    bytes[10] |= 0x01;

    return formatUuid(bytes);
}

function generateNameBasedUuid(
    version: 3 | 5
): string {
    const namespaceValue = byId<HTMLSelectElement>("uuid-namespace").value as UuidNamespace;
    const name = byId<HTMLInputElement>("uuid-name").value;

    if (name.length === 0) {
        throw new Error(`UUID v${version} requires a name.`);
    }

    const namespaceUuid = namespaceValue === "custom" ? byId<HTMLInputElement>("uuid-custom-namespace").value.trim() : UUID_NAMESPACES[namespaceValue];

    if (!parseUuid(namespaceUuid)) {
        throw new Error("Enter a valid namespace UUID.");
    }

    try {
        return version === 3 ? uuidV3(name, namespaceUuid) : uuidV5(name, namespaceUuid);

    } catch (error) {
        const details = error instanceof Error ? error.message : "Unknown UUID generation error.";

        throw new Error(`Failed to generate UUID v${version}: ${details}`);
    }
}

function setPasswordResultAvailable(available: boolean): void {
    const copyButton = byId<HTMLButtonElement>("gen-copy");
    const showQrButton = byId<HTMLButtonElement>("gen-show-qr");

    copyButton.disabled = !available;
    showQrButton.disabled = !available;
    copyButton.classList.toggle("primary", available);
    showQrButton.classList.toggle("primary", available);
}

export function clearPasswordGenerator(): void {
    byId<HTMLInputElement>("gen-output").value = "";

    updatePasswordStrength("", {
        containerId: "gen-strength",
        barId: "gen-strength-bar",
        labelId: "gen-strength-label"
    });

    setPasswordResultAvailable(false);
}

function randomBytes(
    length: number
): Uint8Array {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return bytes;
}

function formatUuid(
    bytes: Uint8Array
): string {
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0"));

    return [
        hex.slice(0, 4).join(""),
        hex.slice(4, 6).join(""),
        hex.slice(6, 8).join(""),
        hex.slice(8, 10).join(""),
        hex.slice(10, 16).join("")
    ].join("-");
}

function parseUuid(
    value: string
): Uint8Array | undefined {
    const normalized = value.trim().replace(/[{}]/g, "").replace(/-/g, "");

    if (!/^[0-9a-fA-F]{32}$/.test(normalized)) {
        return undefined;
    }

    return hexToBytes(normalized);
}

function hexToBytes(
    value: string
): Uint8Array {
    const bytes = new Uint8Array(value.length / 2);

    for (let index = 0; index < value.length; index += 2) {
        bytes[index / 2] = Number.parseInt(value.slice(index, index + 2), 16);
    }

    return bytes;
}

function clearUuidError(): void {
    hideMessage("uuid-error");
}

function showUuidError(
    message: string
): void {
    showMessage("uuid-error", message);
}
