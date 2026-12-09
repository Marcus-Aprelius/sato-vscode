import QRCode from "qrcode";
import { app } from "../state";
import { vscode } from "../globals";
import { closeModal, openModal } from "./modalLifecycle";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { hideMessage, maybeById, setElementVisibility, setElementVisible, showMessage } from "../dom";


type CryptoOutputFormat = | "PEM" | "DER" | "RFC4716" | "PKCS8" | "RSA_PKCS1_PEM" | "RSA_PKCS1_DER"
    | "RSA_PKCS8_PEM" | "RSA_PKCS8_DER" | "RSA_SPKI_PEM" | "RSA_SPKI_DER" | "RSA_PUBLIC_PKCS1_PEM"
    | "RSA_PUBLIC_PKCS1_DER" | "EC_SEC1_PEM" | "EC_SEC1_DER" | "EC_PKCS8_PEM" | "EC_PKCS8_DER"
    | "EC_SPKI_PEM" | "EC_SPKI_DER" | "SPC_CMS_PEM" | "SPC_CERTIFICATES_PEM" | "SPC_CERTIFICATES_DER"
    | "SPC_CERTIFICATE_CHAIN_P7B" | "VCARD_3" | "VCARD_4" | "VCARD_TXT" | "VCARD_YAML" | "VCARD_JSON";

interface AvailableOutputFormat {
    value: CryptoOutputFormat;
    label: string;
    extension: string;
    outputFileName: string;
    operation?: "convert" | "extract";
}

interface CryptoConversionData {
    entryId: string;
    initialTab?: ConverterTab;
    fileName: string;
    filePath: string;
    type: string;
    sourceFormat: string;
    outputFormat: CryptoOutputFormat;
    availableOutputFormats: AvailableOutputFormat[];
    outputFileName: string;
    subject: string;
    issuer: string;
    validTo: string;
    sha256: string;
}

let conversionData: CryptoConversionData | undefined;
type ConverterTab = | "convert" | "extract" | "base64" | "qr" | "yamlJson";
let activeConverterTab: ConverterTab = "convert";
let base64LiveMode = true;
let yamlJsonLiveMode = true;
let yamlJsonSourceFilePath = "";
let qrDataUrl = "";

export function openCryptoConverter(
    data: CryptoConversionData
): void {
    conversionData = data;

    setText("converter-source-file", data.fileName);
    setText("converter-source-type", data.type);
    setText("converter-source-format", data.sourceFormat);
    setOptionalText("converter-source-subject", data.subject);
    setOptionalText("converter-source-issuer", data.issuer);
    setOptionalText("converter-source-valid-to", data.validTo);
    setText("converter-source-sha256", data.sha256);

    const convertFormats = formatsForTab(data, "convert");
    const extractFormats = formatsForTab(data, "extract");
    const requestedTab = data.initialTab || "convert";
    const requestedFormats = requestedTab === "extract" ? extractFormats : convertFormats;
    activeConverterTab = requestedFormats.length > 0 ? requestedTab : convertFormats.length > 0 ? "convert" : "extract";

    const activeFormats = activeConverterTab === "convert" ? convertFormats : extractFormats;
    const noActiveFormats = activeFormats.length === 0;
    populateOutputFormats(activeFormats);

    const outputFormat = maybeById<HTMLSelectElement>("converter-output-format");
    const outputFilePath = maybeById<HTMLInputElement>("converter-output-file-path");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    if (outputFilePath) {
        outputFilePath.value = sourceDirectory(data.filePath);
        outputFilePath.disabled = false;
    }

    setControlDisabled("converter-output-format", noActiveFormats);
    setControlDisabled("converter-output-file-name", noActiveFormats);
    setControlDisabled("converter-output-file-path-browse", false);
    setControlDisabled("converter-output-file-name-copy", noActiveFormats);
    setElementVisibility("converter-output-section", true);
    setElementVisible("converter-source-details", true);

    updateConverterTabs();
    openModal("converter-modal");
    setTimeout(() => { outputFileName?.focus(); outputFileName?.select(); }, 0);
}

export function bindConverterModalActions(): void {
    maybeById("converter-cancel")?.addEventListener("click", closeCryptoConverter);
    maybeById("converter-close")?.addEventListener("click", (event) => {event.preventDefault(); event.stopPropagation(); closeCryptoConverter();});
    maybeById("converter-convert")?.addEventListener("click", submitCryptoConversion);
    maybeById("converter-output-format")?.addEventListener("change", updateOutputFileExtension);
    maybeById("converter-source-browse")?.addEventListener("click", () => { vscode.postMessage({type: "selectCryptoConversionSource"}); });
    maybeById("converter-tab-convert")?.addEventListener("click", () => { setConverterTab("convert"); });
    maybeById("converter-tab-extract")?.addEventListener("click", () => { setConverterTab("extract"); });

    maybeById("converter-output-file-path-browse")?.addEventListener("click", () => {
        if (!conversionData) {
            return;
        }

        const outputFilePath = maybeById<HTMLInputElement>("converter-output-file-path");

        vscode.postMessage({
            type: "selectCryptoConversionDirectory",
            initialPath: outputFilePath?.value.trim() || sourceDirectory(conversionData.filePath)
        });
    });

    maybeById("converter-output-file-name-copy")?.addEventListener("click", () => {
        const fileName = maybeById<HTMLInputElement>("converter-output-file-name")?.value.trim();

        if (!fileName) {
            return;
        }

        vscode.postMessage({type: "copyText", text: fileName});
    });

    document.querySelectorAll(".converter-copy-source").forEach((button) => {
        button.addEventListener("click", () => {
            const sourceId = (button as HTMLElement).dataset.copySource;

            if (!sourceId) {
                return;
            }

            const element = maybeById<HTMLElement>(sourceId);

            if (!element) {
                return;
            }

            vscode.postMessage({type: "copyText", text: element.textContent || ""});
        });
    });

    maybeById("converter-tab-base64")?.addEventListener("click", () => { setConverterTab("base64"); });
    maybeById("converter-tab-qr")?.addEventListener("click", () => { setConverterTab("qr"); });
    maybeById("converter-tab-yaml-json")?.addEventListener("click", () => { setConverterTab("yamlJson"); });

    maybeById("yaml-json-input")?.addEventListener("input", () => {
        updateYamlJsonCharacterCounts();

        if (yamlJsonLiveMode) {
            processYamlJson();
        }
    });

    maybeById("yaml-json-operation")?.addEventListener("change", () => {
        updateYamlJsonInterface(); clearYamlJsonError();

        if (yamlJsonLiveMode) {
            processYamlJson();
        }
    });

    maybeById("yaml-json-live-mode")?.addEventListener("click", () => {
        yamlJsonLiveMode = !yamlJsonLiveMode; updateYamlJsonLiveModeButton(); updateYamlJsonActionButton();

        if (yamlJsonLiveMode) {
            processYamlJson();
        }
    });

    maybeById("yaml-json-swap")?.addEventListener("click", () => {swapYamlJsonFields();});
    maybeById("yaml-json-upload")?.addEventListener("click", () => {vscode.postMessage({type: "openYamlJsonFile"});});

    maybeById("yaml-json-download")?.addEventListener("click", () => {
        const output = maybeById<HTMLTextAreaElement>("yaml-json-output");
        const operation = maybeById<HTMLSelectElement>("yaml-json-operation");

        if (!output?.value || !operation) {
            return;
        }

        const format: "yaml" | "json" = operation.value === "json-to-yaml" ? "yaml" : "json";
        vscode.postMessage({ type: "saveYamlJsonFile", content: output.value, format, sourceFilePath: yamlJsonSourceFilePath});
    });

    maybeById("yaml-json-paste")?.addEventListener("click", async () => {
        const input = maybeById<HTMLTextAreaElement>("yaml-json-input");

        if (!input) {
            return;
        }

        try {
            input.value = await navigator.clipboard.readText();
            input.focus();
            updateYamlJsonCharacterCounts();

            if (yamlJsonLiveMode) {
                processYamlJson();
            }

        } catch {
            showYamlJsonError("Failed to read text from the clipboard.");
        }
    });

    maybeById("yaml-json-clear")?.addEventListener("click", () => {
        clearYamlJsonFields();
        maybeById<HTMLTextAreaElement>("yaml-json-input")?.focus();
    });

    maybeById("yaml-json-copy")?.addEventListener("click",() => {
        const output = maybeById<HTMLTextAreaElement>("yaml-json-output");

        if (!output?.value) {
            return;
        }

        vscode.postMessage({type: "copyText", text: output.value});
    });

    maybeById("base64-live-mode")?.addEventListener("click", () => {
        base64LiveMode = !base64LiveMode;
        updateBase64LiveModeButton();
        updateBase64ActionButton();

        if (base64LiveMode) {
            processBase64Text();
        }
    });

    maybeById("base64-operation")?.addEventListener("change", () => {
        clearBase64Error();
        updateBase64ActionButton();

        if (base64LiveMode) {
            processBase64Text();
        }
    });

    maybeById("base64-format")?.addEventListener("change", () => {
        clearBase64Error();

        if (base64LiveMode) {
            processBase64Text();
        }
    });

    maybeById("base64-input")?.addEventListener("input", () => {
        updateBase64CharacterCounts(); clearBase64Error(); updateBase64ActionButton();

        if (base64LiveMode) {
            processBase64Text();
        }
    });

    maybeById("base64-paste")?.addEventListener("click", async () => {
        try {
            const input = maybeById<HTMLTextAreaElement>("base64-input");

            if (!input) {
                return;
            }

            input.value = await navigator.clipboard.readText();
            updateBase64CharacterCounts();
            clearBase64Error();
            updateBase64ActionButton();

            if (base64LiveMode) {
                processBase64Text();
            }
            input.focus();

        } catch {
            showBase64Error("Failed to read text from the clipboard.");
        }
    });

    maybeById("base64-copy")?.addEventListener("click", () => {
        const output = maybeById<HTMLTextAreaElement>("base64-output")?.value || "";

        if (!output) {
            return;
        }

        vscode.postMessage({type: "copyText", text: output});
    });

    maybeById("base64-show-qr")?.addEventListener("click", showBase64OutputQr);
    maybeById("base64-clear")?.addEventListener("click", () => { clearBase64Fields(); maybeById<HTMLTextAreaElement>("base64-input")?.focus(); });
    maybeById("base64-swap")?.addEventListener("click", () => { swapBase64Fields(); });
    maybeById("qr-input")?.addEventListener("input", () => { void generateQrCode(); });
    maybeById("qr-upload")?.addEventListener("click", () => { vscode.postMessage({type: "openQrTextFile"}); });
    maybeById("qr-paste")?.addEventListener("click", async () => {
        const input = maybeById<HTMLTextAreaElement>("qr-input");

        if (!input) {
            return;
        }

        try {
            input.value = await navigator.clipboard.readText();
            input.focus();

            await generateQrCode();

        } catch {
            showQrError("Failed to read text from the clipboard.");
        }
    });

    maybeById("qr-clear")?.addEventListener("click", () => { clearQrCode(); maybeById<HTMLTextAreaElement>("qr-input")?.focus(); });
    maybeById("qr-copy")?.addEventListener("click", () => { void copyQrCodeImage(); });
    maybeById("qr-save")?.addEventListener("click", () => { void saveQrCodeImage(); });

    bindYamlJsonSynchronizedScrolling();
}

function bindYamlJsonSynchronizedScrolling(): void {
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
    const output = maybeById<HTMLTextAreaElement>("yaml-json-output");

    if (!input || !output) {
        return;
    }

    let synchronizing = false;

    const synchronizeScroll = (source: HTMLTextAreaElement, target: HTMLTextAreaElement): void => {
        if (synchronizing) {
            return;
        }

        synchronizing = true;

        const sourceVerticalRange = source.scrollHeight - source.clientHeight;
        const targetVerticalRange = target.scrollHeight - target.clientHeight;
        const verticalRatio = sourceVerticalRange > 0 ? source.scrollTop / sourceVerticalRange: 0;
        target.scrollTop = verticalRatio * Math.max(0, targetVerticalRange);

        const sourceHorizontalRange = source.scrollWidth - source.clientWidth;
        const targetHorizontalRange = target.scrollWidth - target.clientWidth;
        const horizontalRatio = sourceHorizontalRange > 0 ? source.scrollLeft / sourceHorizontalRange : 0;
        target.scrollLeft = horizontalRatio * Math.max(0, targetHorizontalRange);

        requestAnimationFrame(() => { synchronizing = false; });
    };

    input.addEventListener("scroll", () => { synchronizeScroll(input, output); });
    output.addEventListener("scroll", () => { synchronizeScroll(output, input); });
}

export function openBase64Converter(): void {
    openEmptyCryptoConverter();
    setConverterTab("base64");
}

export function openQrCodeGenerator(): void {
    openEmptyCryptoConverter();
    clearQrCode();
    setConverterTab("qr");
}

export function openYamlJsonConverter(): void {
    yamlJsonSourceFilePath = "";
    openEmptyCryptoConverter();
    setConverterTab("yamlJson");
}

export function setYamlJsonFileContent(
    content: string,
    format: "yaml" | "json",
    filePath: string
): void {
    openEmptyCryptoConverter();
    setConverterTab("yamlJson");

    yamlJsonSourceFilePath = filePath;
    const operation = maybeById<HTMLSelectElement>("yaml-json-operation");
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");

    if (!operation || !input) {
        return;
    }

    operation.value = format === "json" ? "json-to-yaml" : "yaml-to-json";
    input.value = content;

    updateYamlJsonInterface();
    clearYamlJsonError();
    updateYamlJsonCharacterCounts();

    if (yamlJsonLiveMode) {
        processYamlJson();
    } else {
        updateYamlJsonActionButton();
    }

    setTimeout(() => { input.focus(); input.setSelectionRange(0, 0); input.scrollTop = 0; input.scrollLeft = 0; }, 0);
}

export function openQrCodeGeneratorWithValue(
    value: string
): void {
    openEmptyCryptoConverter();
    clearQrCode();
    setConverterTab("qr");

    const input = maybeById<HTMLTextAreaElement>("qr-input");

    if (!input) {
        return;
    }

    input.value = value;
    void generateQrCode();
    setTimeout(() => { input.focus(); input.select(); }, 0);
}

export function setQrTextFileContent(
    content: string
): void {
    openQrCodeGeneratorWithValue(content);
}

export function openEmptyCryptoConverter(): void {
    conversionData = undefined;
    setElementVisible("converter-source-details", false);
    setElementVisibility("converter-output-section", false);
    setText("converter-source-file", "No file selected");
    setText("converter-source-type", "");
    setText("converter-source-format", "");
    setText("converter-source-subject", "");
    setText("converter-source-issuer", "");
    setText("converter-source-valid-to", "");
    setText("converter-source-sha256", "");

    activeConverterTab = "convert";
    updateConverterTabs();

    const outputFormat = maybeById<HTMLSelectElement>("converter-output-format");
    const outputFilePath = maybeById<HTMLInputElement>("converter-output-file-path");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    setControlDisabled("converter-output-file-path-browse", true);
    setControlDisabled("converter-output-file-name-copy", true);
    setControlDisabled("converter-convert", true);

    if (outputFormat) {
        outputFormat.innerHTML = "";
    }

    if (outputFilePath) {
        outputFilePath.value = "";
    }

    if (outputFileName) {
        outputFileName.value = "";
    }

    setControlDisabled("converter-output-format", true);
    setControlDisabled("converter-output-file-path", true);
    setControlDisabled("converter-output-file-name", true);
    openModal("converter-modal");
}

function submitCryptoConversion(): void {
    if (activeConverterTab === "yamlJson") {
        processYamlJson();
        return;
    }

    if (activeConverterTab === "base64") {
        processBase64Text();
        return;
    }

    if (!conversionData) {
        return;
    }

    const outputFormat = maybeById<HTMLSelectElement>("converter-output-format");
    const outputFilePath = maybeById<HTMLInputElement>("converter-output-file-path");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    if (!outputFormat || !outputFilePath || !outputFileName) {
        return;
    }

    const filePath = outputFilePath.value.trim();

    if (!filePath) {
        outputFilePath.focus();
        return;
    }

    const fileName = outputFileName.value.trim();

    if (!fileName) {
        outputFileName.focus();
        return;
    }

    vscode.postMessage({
        type: "convertCryptoFile",
        entryId: conversionData.entryId,
        outputFormat: outputFormat.value as CryptoOutputFormat,
        outputFilePath: filePath,
        outputFileName: fileName
    });

    closeCryptoConverter();
}

function updateOutputFileExtension(): void {
    if (!conversionData) {
        return;
    }

    const outputFormat = maybeById<HTMLSelectElement>("converter-output-format");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    if (!outputFormat || !outputFileName) {
        return;
    }

    const selectedFormat = conversionData.availableOutputFormats.find((format) => format.value === outputFormat.value);

    if (!selectedFormat) {
        return;
    }

    outputFileName.value = selectedFormat.outputFileName;
}

function closeCryptoConverter(): void {
    conversionData = undefined;

    const outputFilePath = maybeById<HTMLInputElement>("converter-output-file-path");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    if (outputFilePath) {
        outputFilePath.value = "";
    }

    if (outputFileName) {
        outputFileName.value = "";
    }

    closeModal();
}

function setText(
    elementId: string,
    value: string
): void {
    const element = maybeById<HTMLElement>(elementId);

    if (!element) {
        return;
    }

    element.textContent = value || "(empty)";
}

function sourceDirectory(
    filePath: string
): string {
    const normalized = filePath.replace(/\\/g, "/");
    const separatorIndex = normalized.lastIndexOf("/");

    if (separatorIndex < 0) {return "";}

    const directory = normalized.slice(0, separatorIndex);

    if (filePath.includes("\\")) {
        return directory.replace(/\//g, "\\");
    }

    return directory;
}

function setOptionalText(
    elementId: string,
    value: string
): void {
    const element = maybeById<HTMLElement>(elementId);

    if (!element) {
        return;
    }

    const row = element.closest(".converter-field") as HTMLElement | null;
    const normalizedValue = value.trim();
    element.textContent = normalizedValue;

    if (row) {
        row.style.display = normalizedValue ? "" : "none";
    }
}

function setConverterTab(
    tab: ConverterTab
): void {

    if (tab === "yamlJson") {
        activeConverterTab = "yamlJson";
        clearYamlJsonFields();
        const operation = maybeById<HTMLSelectElement>("yaml-json-operation");

        if (operation) {
            operation.value = app.settings.yamlJsonDefaultOperation || "yaml-to-json";
        }
        updateYamlJsonInterface();
        updateYamlJsonLiveModeButton();
        updateConverterTabs();

        const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
        setTimeout(() => { input?.focus(); }, 0);

        return;
    }

    if (tab === "qr") {
        clearQrCode();
        activeConverterTab = "qr";
        updateConverterTabs();
        const input = maybeById<HTMLTextAreaElement>("qr-input");
        setTimeout(() => { input?.focus(); }, 0);

        return;
    }

    if (tab === "base64") {
        activeConverterTab = "base64";
        clearBase64Fields();

        const operation = maybeById<HTMLSelectElement>("base64-operation");
        const format = maybeById<HTMLSelectElement>("base64-format");

        if (operation) {
            operation.value = app.settings.base64DefaultOperation || "encode";
        }

        if (format) {
            format.value = app.settings.base64DefaultFormat || "base64url";
        }

        updateBase64LiveModeButton();
        updateConverterTabs();

        const input = maybeById<HTMLTextAreaElement>("base64-input");
        setTimeout(() => { input?.focus(); }, 0);

        return;
    }

    if (!conversionData) {
        activeConverterTab = tab;
        updateConverterTabs();

        return;
    }

    const availableFormats = formatsForTab(conversionData, tab);

    if (availableFormats.length === 0) {
        return;
    }

    activeConverterTab = tab;
    updateConverterTabs();
    populateOutputFormats(availableFormats);
}

function formatsForTab(
    data: CryptoConversionData,
    tab: ConverterTab
): AvailableOutputFormat[] {
    return data.availableOutputFormats.filter((format) => (format.operation || "convert") === tab);
}

function populateOutputFormats(
    formats: AvailableOutputFormat[]
): void {
    const outputFormat = maybeById<HTMLSelectElement>("converter-output-format");
    const outputFileName = maybeById<HTMLInputElement>("converter-output-file-name");

    if (!outputFormat) {
        return;
    }

    outputFormat.innerHTML = "";

    for (const format of formats) {
        const option = document.createElement("option");

        option.value = format.value;
        option.textContent = format.label;
        option.dataset.extension = format.extension;
        outputFormat.appendChild(option);
    }

    const firstFormat = formats[0];

    if (!firstFormat) {
        if (outputFileName) {
            outputFileName.value = "";
        }

        return;
    }

    if (outputFileName) {
        outputFileName.value = firstFormat.outputFileName;
    }
}

function updateConverterTabs(): void {
    const convertTab = maybeById<HTMLButtonElement>("converter-tab-convert");
    const extractTab = maybeById<HTMLButtonElement>("converter-tab-extract");
    const base64Tab = maybeById<HTMLButtonElement>("converter-tab-base64");
    const qrTab = maybeById<HTMLButtonElement>("converter-tab-qr");
    const yamlJsonTab = maybeById<HTMLButtonElement>("converter-tab-yaml-json");
    const actionButton = maybeById<HTMLButtonElement>("converter-convert");
    const fileContent = maybeById<HTMLElement>("converter-file-content");
    const base64Content = maybeById<HTMLElement>("converter-base64-content");
    const qrContent = maybeById<HTMLElement>("converter-qr-content");
    const yamlJsonContent = maybeById<HTMLElement>("converter-yaml-json-content");
    const outputTitle = maybeById<HTMLElement>("converter-output-title");
    const convertFormats = conversionData ? formatsForTab(conversionData, "convert") : [];
    const extractFormats = conversionData ? formatsForTab(conversionData, "extract") : [];
    const base64Mode = activeConverterTab === "base64";
    const qrMode = activeConverterTab === "qr";
    const yamlJsonMode = activeConverterTab === "yamlJson";
    const textToolMode = base64Mode || qrMode || yamlJsonMode;

    if (convertTab) {
        convertTab.disabled = !!conversionData && convertFormats.length === 0;
        convertTab.classList.toggle("active", activeConverterTab === "convert");
    }

    if (extractTab) {
        extractTab.disabled = !!conversionData && extractFormats.length === 0;
        extractTab.classList.toggle("active", activeConverterTab === "extract");
    }

    base64Tab?.classList.toggle("active", base64Mode);
    qrTab?.classList.toggle("active", qrMode);
    yamlJsonTab?.classList.toggle("active", yamlJsonMode);

    if (fileContent) {
        fileContent.style.display = textToolMode ? "none" : "";
    }

    if (base64Content) {
        base64Content.style.display = base64Mode ? "flex" : "none";
    }

    if (qrContent) {
        qrContent.style.display = qrMode ? "block" : "none";
    }

    if (yamlJsonContent) {
        yamlJsonContent.style.display = yamlJsonMode ? "flex" : "none";
    }

    if (yamlJsonMode) {
        if (actionButton) {
            actionButton.style.display = "";
        }

        updateYamlJsonActionButton();
        return;
    }

    if (qrMode) {
        if (actionButton) {
            actionButton.style.display = "none";
        }

        return;
    }

    if (actionButton) {
        actionButton.style.display = "";
    }

    if (base64Mode) {
        updateBase64ActionButton();
        return;
    }

    if (actionButton) {
        actionButton.textContent = activeConverterTab === "extract" ? "Extract" : "Convert";
        actionButton.disabled = activeConverterTab === "extract" ? extractFormats.length === 0 : convertFormats.length === 0;
    }

    if (outputTitle) {
        outputTitle.textContent = "Destination";
        outputTitle.title = activeConverterTab === "extract" ? "Click Extract to create the output file" : "Click Convert to create the output file";
    }
}

function processBase64Text(): void {
    const input = maybeById<HTMLTextAreaElement>("base64-input");
    const output = maybeById<HTMLTextAreaElement>("base64-output");
    const operation = maybeById<HTMLSelectElement>("base64-operation");
    const format = maybeById<HTMLSelectElement>("base64-format");

    if (!input || !output || !operation || !format) {
        return;
    }

    clearBase64Error();

    try {
        output.value = operation.value === "decode" ? decodeEncodedText(input.value, format.value) : encodeText(input.value, format.value);
        updateBase64CharacterCounts();

    } catch (error) {
        output.value = "";
        updateBase64CharacterCounts();
        showBase64Error(error instanceof Error ? error.message : "Encoding conversion failed.");
    }
}

function encodeText(
    value: string,
    format: string
): string {
    const bytes = new TextEncoder().encode(value);

    switch (format) {
        case "base64":
            return encodeBase64Bytes(bytes);

        case "base64url":
            return encodeBase64Bytes(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

        case "base64-mime":
            return encodeBase64MimeBytes(bytes);

        case "base32":
            return encodeBase32Bytes(bytes, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567");

        case "base32hex":
            return encodeBase32Bytes(bytes, "0123456789ABCDEFGHIJKLMNOPQRSTUV");

        case "base32-crockford":
            return encodeBase32Bytes(bytes, "0123456789ABCDEFGHJKMNPQRSTVWXYZ").replace(/=+$/g, "");

        case "base58-bitcoin":
            return encodeBase58BitcoinBytes(bytes);

        case "ascii85":
            return encodeAscii85Bytes(bytes);

        case "z85":
            return encodeZ85Bytes(bytes);

        case "hex":
            return encodeHexBytes(bytes);

        default:
            throw new Error("Unsupported encoding format.");
    }
}

function decodeEncodedText(
    value: string,
    format: string
): string {
    let bytes: Uint8Array;

    switch (format) {
        case "base64":
        case "base64-mime":
            bytes = decodeBase64Bytes(value, false);
            break;

        case "base64url":
            bytes = decodeBase64Bytes(value, true);
            break;

        case "base32":
            bytes = decodeBase32Bytes(value, "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567");
            break;

        case "base32hex":
            bytes = decodeBase32Bytes(value, "0123456789ABCDEFGHIJKLMNOPQRSTUV");
            break;

        case "base32-crockford":
            bytes = decodeBase32CrockfordBytes(value);
            break;

        case "base58-bitcoin":
            bytes = decodeBase58BitcoinBytes(value);
            break;

        case "ascii85":
            bytes = decodeAscii85Bytes(value);
            break;

        case "z85":
            bytes = decodeZ85Bytes(value);
            break;

        case "hex":
            bytes = decodeHexBytes(value);
            break;

        default:
            throw new Error("Unsupported encoding format.");
    }

    try {
        return new TextDecoder("utf-8", {fatal: true}).decode(bytes);

    } catch {
        throw new Error("The decoded data is not valid UTF-8 text.");
    }
}

function encodeBase64Bytes(
    bytes: Uint8Array
): string {
    let binary = "";

    for (const byte of bytes) {
        binary += String.fromCharCode(byte);
    }

    return window.btoa(binary);
}

function decodeBase64Bytes(
    value: string,
    urlSafe: boolean
): Uint8Array {
    const compact = value.replace(/\s+/g, "");

    if (!compact) {
        return new Uint8Array();
    }

    let normalized = urlSafe ? compact.replace(/-/g, "+").replace(/_/g, "/") : compact;

    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
        throw new Error("The input is not valid Base64 data.");
    }

    if (normalized.includes("=") && !/={1,2}$/.test(normalized)) {
        throw new Error("The Base64 padding is invalid.");
    }

    normalized = normalized.replace(/=+$/g, "");
    const remainder = normalized.length % 4;

    if (remainder === 1) {
        throw new Error("The Base64 length is invalid.");
    }

    normalized += "=".repeat((4 - remainder) % 4);
    let binary: string;

    try {
        binary = window.atob(normalized);

    } catch {
        throw new Error("The input is not valid Base64 data.");
    }

    return Uint8Array.from(binary, character => character.charCodeAt(0));
}

function encodeBase64MimeBytes(
    bytes: Uint8Array
): string {
    const encoded = encodeBase64Bytes(bytes);
    return encoded.match(/.{1,76}/g)?.join("\r\n") || "";
}

function encodeBase32Bytes(
    bytes: Uint8Array,
    alphabet: string
): string {
    if (bytes.length === 0) {
        return "";
    }

    let output = "";
    let buffer = 0;
    let bits = 0;

    for (const byte of bytes) {
        buffer = (buffer << 8) | byte;
        bits += 8;

        while (bits >= 5) {
            bits -= 5;
            output += alphabet[(buffer >>> bits) & 31];
        }

        buffer &= (1 << bits) - 1;
    }

    if (bits > 0) {
        output += alphabet[(buffer << (5 - bits)) & 31];
    }

    while (output.length % 8 !== 0) {
        output += "=";
    }

    return output;
}

function decodeBase32Bytes(
    value: string,
    alphabet: string
): Uint8Array {
    const compact = value.replace(/\s+/g, "").toUpperCase();

    if (!compact) {
        return new Uint8Array();
    }

    if (!/^[A-Z2-7=]+$/.test(compact) &&
        alphabet.startsWith("A")) {
        throw new Error("The input is not valid Base32 data.");
    }

    if (!/^[0-9A-V=]+$/.test(compact) &&
        alphabet.startsWith("0")) {
        throw new Error("The input is not valid Base32hex data.");
    }

    if (compact.includes("=") && !/=+$/.test(compact)) {
        throw new Error("The Base32 padding is invalid.");
    }

    const normalized = compact.replace(/=+$/g, "");
    let buffer = 0;
    let bits = 0;
    const output: number[] = [];

    for (const character of normalized) {
        const index = alphabet.indexOf(character);

        if (index < 0) {
            throw new Error(alphabet.startsWith("0") ? "The input is not valid Base32hex data." : "The input is not valid Base32 data.");
        }

        buffer = (buffer << 5) | index;
        bits += 5;

        if (bits >= 8) {
            bits -= 8;
            output.push((buffer >>> bits) & 255);
            buffer &= (1 << bits) - 1;
        }
    }

    if (bits > 0 && buffer !== 0) {
        throw new Error("The Base32 trailing bits are invalid.");
    }

    return new Uint8Array(output);
}

function encodeHexBytes(
    bytes: Uint8Array
): string {
    return Array.from(bytes).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function decodeHexBytes(
    value: string
): Uint8Array {
    const compact = value.replace(/\s+/g, "");

    if (!compact) {
        return new Uint8Array();
    }

    if (!/^[0-9a-fA-F]+$/.test(compact)) {
        throw new Error("The input is not valid hexadecimal data.");
    }

    if (compact.length % 2 !== 0) {
        throw new Error("Hexadecimal data must contain an even number of characters.");
    }

    const output = new Uint8Array(compact.length / 2);

    for (let index = 0; index < compact.length; index += 2) {
        output[index / 2] = Number.parseInt(compact.slice(index, index + 2), 16);
    }

    return output;
}

function swapBase64Fields(): void {
    const input = maybeById<HTMLTextAreaElement>("base64-input");
    const output = maybeById<HTMLTextAreaElement>("base64-output");
    const operation = maybeById<HTMLSelectElement>("base64-operation");

    if (!input || !output || !operation) {
        return;
    }

    const previousInput = input.value;
    input.value = output.value;
    output.value = previousInput;
    operation.value = operation.value === "encode" ? "decode" : "encode";

    clearBase64Error();
    updateBase64CharacterCounts();
    updateBase64ActionButton();

    if (base64LiveMode) {
        processBase64Text();
    }

    input.focus();
}

function clearBase64Fields(): void {
    const input = maybeById<HTMLTextAreaElement>("base64-input");
    const output = maybeById<HTMLTextAreaElement>("base64-output");

    if (input) {
        input.value = "";
    }

    if (output) {
        output.value = "";
    }

    clearBase64Error();
    updateBase64CharacterCounts();
    updateBase64ActionButton();
}

function showBase64OutputQr(): void {
    const output = maybeById<HTMLTextAreaElement>("base64-output");
    const qrInput = maybeById<HTMLTextAreaElement>("qr-input");

    if (!output?.value || !qrInput) {
        return;
    }

    const value = output.value;
    setConverterTab("qr");
    qrInput.value = value;
    void generateQrCode();

    setTimeout(() => { qrInput.focus(); qrInput.select(); }, 0);
}

function updateBase64CharacterCounts(): void {
    const input = maybeById<HTMLTextAreaElement>("base64-input");
    const output = maybeById<HTMLTextAreaElement>("base64-output");
    const inputCount = maybeById<HTMLElement>("base64-input-count");
    const outputCount = maybeById<HTMLElement>("base64-output-count");
    const inputLength = input?.value.length || 0;
    const outputLength = output?.value.length || 0;

    setControlDisabled("base64-show-qr", outputLength === 0);

    if (inputCount) {
        inputCount.textContent = formatCharacterCount(inputLength);
    }

    if (outputCount) {
        outputCount.textContent = formatCharacterCount(outputLength);
    }
}

function updateBase64ActionButton(): void {
    if (activeConverterTab !== "base64") {
        return;
    }

    const actionButton = maybeById<HTMLButtonElement>("converter-convert");
    const operation = maybeById<HTMLSelectElement>("base64-operation");
    const input = maybeById<HTMLTextAreaElement>("base64-input");

    if (!actionButton || !operation) {
        return;
    }

    actionButton.textContent = operation.value === "decode" ? "Decode" : "Encode";
    actionButton.disabled = base64LiveMode || !input?.value;
    actionButton.title = base64LiveMode ? "Conversion runs automatically in Live Mode" : "";
}

function clearBase64Error(): void {
    hideMessage("base64-error");
}

function showBase64Error(message: string): void {
    showMessage("base64-error", message);
}

function updateBase64LiveModeButton(): void {
    updateLiveModeButton("base64-live-mode", base64LiveMode, "Base64");
}

function yamlJsonOutputIndentation():
    | number | string {
    switch (app.settings.yamlJsonIndentation) {
        case "spaces-4":
            return 4;

        case "tabs":
            return "\t";

        case "spaces-2":
        default:
            return 2;
    }
}

function processYamlJson(): void {
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
    const output = maybeById<HTMLTextAreaElement>("yaml-json-output");
    const operation = maybeById<HTMLSelectElement>("yaml-json-operation");

    if (!input || !output || !operation) {
        return;
    }

    clearYamlJsonError();

    if (!input.value.trim()) {
        output.value = "";
        updateYamlJsonCharacterCounts();
        updateYamlJsonActionButton();
        return;
    }

    try {
        if (operation.value === "json-to-yaml") {
            const parsed = JSON.parse(input.value);
            output.value = stringifyYaml(parsed, { indent: 2, lineWidth: 0 });

        } else {
            const parsed = parseYaml(input.value);
            output.value = JSON.stringify(parsed, null, yamlJsonOutputIndentation()) + "\n";
        }

    } catch (error) {
        output.value = "";
        showYamlJsonError(error instanceof Error ? error.message : "Failed to convert YAML or JSON.");
    }

    updateYamlJsonCharacterCounts();
    updateYamlJsonActionButton();
}

function updateYamlJsonInterface(): void {
    const operation = maybeById<HTMLSelectElement>("yaml-json-operation");
    const inputTitle = maybeById<HTMLElement>("yaml-json-input-title");
    const outputTitle = maybeById<HTMLElement>("yaml-json-output-title");
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");

    if (!operation) {
        return;
    }

    const jsonToYaml = operation.value === "json-to-yaml";

    if (inputTitle) {
        inputTitle.textContent = jsonToYaml ? "JSON Input" : "YAML Input";
    }

    if (outputTitle) {
        outputTitle.textContent = jsonToYaml ? "YAML Output" : "JSON Output";
    }

    if (input) {
        input.placeholder = jsonToYaml ? "Enter JSON data" : "Enter YAML data";
    }
}

function swapYamlJsonFields(): void {
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
    const output = maybeById<HTMLTextAreaElement>("yaml-json-output");
    const operation = maybeById<HTMLSelectElement>("yaml-json-operation");

    if (!input || !output || !operation) {
        return;
    }

    const previousOutput = output.value;
    operation.value = operation.value === "yaml-to-json" ? "json-to-yaml" : "yaml-to-json";
    input.value = previousOutput;
    output.value = "";

    updateYamlJsonInterface();
    clearYamlJsonError();
    updateYamlJsonCharacterCounts();

    if (yamlJsonLiveMode && input.value.trim()) {
        processYamlJson();
    }

    input.focus();
}

function clearYamlJsonFields(): void {
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
    const output = maybeById<HTMLTextAreaElement>("yaml-json-output");

    if (input) {
        input.value = "";
    }

    if (output) {
        output.value = "";
    }

    clearYamlJsonError();
    updateYamlJsonCharacterCounts();
    updateYamlJsonActionButton();
}

function updateYamlJsonCharacterCounts(): void {
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");
    const output = maybeById<HTMLTextAreaElement>("yaml-json-output");
    const inputCount = maybeById<HTMLElement>("yaml-json-input-count");
    const outputCount = maybeById<HTMLElement>("yaml-json-output-count");
    const inputLength = input?.value.length || 0;
    const outputLength = output?.value.length || 0;

    if (inputCount) {
        inputCount.textContent = formatCharacterCount(inputLength);
    }

    if (outputCount) {
        outputCount.textContent = formatCharacterCount(outputLength);
    }

    const outputEmpty = outputLength === 0;
    setControlDisabled("yaml-json-copy", outputEmpty);
    setControlDisabled("yaml-json-download", outputEmpty);
}

function updateYamlJsonLiveModeButton(): void {
    updateLiveModeButton("yaml-json-live-mode", yamlJsonLiveMode, "YAML and JSON");
}

function updateYamlJsonActionButton(): void {
    if (activeConverterTab !== "yamlJson") {
        return;
    }

    const actionButton = maybeById<HTMLButtonElement>("converter-convert");
    const input = maybeById<HTMLTextAreaElement>("yaml-json-input");

    if (!actionButton) {
        return;
    }

    actionButton.textContent = "Convert";
    actionButton.disabled = yamlJsonLiveMode || !input?.value.trim();
    actionButton.title = yamlJsonLiveMode ? "Conversion runs automatically in Live Mode" : "";
}

function clearYamlJsonError(): void {
    hideMessage("yaml-json-error");
}

function showYamlJsonError(message: string): void {
    showMessage("yaml-json-error", message);
}

async function generateQrCode(): Promise<void> {
    const input = maybeById<HTMLTextAreaElement>("qr-input");
    const preview = maybeById<HTMLElement>("qr-preview");
    const canvas = maybeById<HTMLCanvasElement>("qr-canvas");

    if (!input || !preview || !canvas) {
        return;
    }

    updateQrCharacterCount();
    clearQrError();

    const value = input.value;

    if (!value) {
        clearQrPreview();
        return;
    }

    try {
        await QRCode.toCanvas(canvas, value, {
            errorCorrectionLevel: "M",
            margin: 2,
            width: 320,
            color: {dark: "#000000", light: "#ffffff"}
        });

        canvas.style.display = "block";
        const empty = preview.querySelector(".empty");

        if (empty) {
            empty.remove();
        }

        qrDataUrl = canvas.toDataURL("image/png");
        updateQrButtons();

    } catch (error) {
        clearQrPreview();
        showQrError(error instanceof Error ? error.message : "Failed to generate the QR code.");
    }
}

function clearQrPreview(): void {
    const preview = maybeById<HTMLElement>("qr-preview");
    const canvas = maybeById<HTMLCanvasElement>("qr-canvas");

    qrDataUrl = "";

    if (canvas) {
        canvas.style.display = "none";

        const context = canvas.getContext("2d");
        context?.clearRect(0, 0, canvas.width, canvas.height);
    }

    if (preview && !preview.querySelector(".empty")) {
        const empty = document.createElement("div");
        empty.className = "empty";
        empty.textContent = "Enter text to generate a QR code.";
        preview.appendChild(empty);
    }

    updateQrButtons();
}

function clearQrCode(): void {
    const input = maybeById<HTMLTextAreaElement>("qr-input");

    if (input) {
        input.value = "";
    }

    clearQrPreview();
    clearQrError();
    updateQrCharacterCount();
}

function updateQrCharacterCount(): void {
    const input = maybeById<HTMLTextAreaElement>("qr-input");
    const count = maybeById<HTMLElement>("qr-input-count");
    const length = input?.value.length || 0;

    if (count) {
        count.textContent = formatCharacterCount(length);
    }
}

function updateQrButtons(): void {
    const disabled = !qrDataUrl;
    setControlDisabled("qr-copy", disabled);
    setControlDisabled("qr-save", disabled);
}

async function copyQrCodeImage(): Promise<void> {
    const canvas = maybeById<HTMLCanvasElement>("qr-canvas");

    if (!canvas || !qrDataUrl) {
        return;
    }

    try {
        const blob = await canvasToBlob(canvas);
        await navigator.clipboard.write([new ClipboardItem({"image/png": blob})]);
        clearQrError();

    } catch {
        showQrError("Failed to copy the QR code image. Saving as PNG is still available.");
    }
}

function canvasToBlob(
    canvas: HTMLCanvasElement
): Promise<Blob> {
    return new Promise((resolve, reject) => {
        canvas.toBlob(blob => {
            if (blob) {
                resolve(blob);
                return;
            }

            reject(new Error("Failed to create PNG image."));
        }, "image/png");
    });
}

function saveQrCodeImage(): void {
    if (!qrDataUrl) {
        return;
    }

    vscode.postMessage({type: "saveQrCode", pngBase64: qrDataUrl});
}

function clearQrError(): void {
    hideMessage("qr-error");
}

function showQrError(message: string): void {
    showMessage("qr-error", message);
}

function decodeBase32CrockfordBytes(
    value: string
): Uint8Array {
    const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const normalized = value.replace(/[\s-]+/g, "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");

    if (!normalized) {
        return new Uint8Array();
    }

    if (!/^[0-9A-HJKMNP-TV-Z]+$/.test(normalized)) {
        throw new Error("The input is not valid Base32 Crockford data.");
    }

    let buffer = 0;
    let bits = 0;
    const output: number[] = [];

    for (const character of normalized) {
        const index = alphabet.indexOf(character);

        if (index < 0) {
            throw new Error("The input is not valid Base32 Crockford data.");
        }

        buffer = (buffer << 5) | index;
        bits += 5;

        if (bits >= 8) {
            bits -= 8;
            output.push((buffer >>> bits) & 255);
            buffer &= (1 << bits) - 1;
        }
    }

    if (bits > 0 && buffer !== 0) {
        throw new Error("The Base32 Crockford trailing bits are invalid.");
    }

    return new Uint8Array(output);
}

const BASE58_BITCOIN_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function encodeBase58BitcoinBytes(
    bytes: Uint8Array
): string {
    if (bytes.length === 0) {
        return "";
    }

    let leadingZeroCount = 0;

    while (leadingZeroCount < bytes.length && bytes[leadingZeroCount] === 0) {
        leadingZeroCount += 1;
    }

    const digits: number[] = [0];

    for (const byte of bytes) {
        let carry = byte;

        for (let index = 0; index < digits.length; index += 1) {
            const value = digits[index] * 256 + carry;
            digits[index] = value % 58;
            carry = Math.floor(value / 58);
        }

        while (carry > 0) {
            digits.push(carry % 58);
            carry = Math.floor(carry / 58);
        }
    }

    let output = "1".repeat(leadingZeroCount);

    for (let index = digits.length - 1; index >= 0; index -= 1) {
        if (index === digits.length - 1 && digits[index] === 0 && leadingZeroCount === bytes.length) {
            continue;
        }

        output += BASE58_BITCOIN_ALPHABET[digits[index]];
    }

    return output;
}

function decodeBase58BitcoinBytes(
    value: string
): Uint8Array {
    const normalized = value.trim();

    if (!normalized) {
        return new Uint8Array();
    }

    let leadingZeroCount = 0;

    while (leadingZeroCount < normalized.length && normalized[leadingZeroCount] === "1") {
        leadingZeroCount += 1;
    }

    const bytes: number[] = [0];

    for (const character of normalized) {
        const digit = BASE58_BITCOIN_ALPHABET.indexOf(character);

        if (digit < 0) {
            throw new Error(`The input contains an invalid Base58 Bitcoin character: "${character}".`);
        }

        let carry = digit;

        for (let index = 0; index < bytes.length; index += 1) {
            const current = bytes[index] * 58 + carry;
            bytes[index] = current & 255;
            carry = current >>> 8;
        }

        while (carry > 0) {
            bytes.push(carry & 255);
            carry >>>= 8;
        }
    }

    while (bytes.length > 1 && bytes[bytes.length - 1] === 0) {
        bytes.pop();
    }

    const output = new Uint8Array(leadingZeroCount + bytes.length);

    for (let index = 0; index < leadingZeroCount; index += 1) {
        output[index] = 0;
    }

    for (let index = 0; index < bytes.length; index += 1) {
        output[output.length - 1 - index] = bytes[index];
    }

    return output;
}

function encodeAscii85Bytes(
    bytes: Uint8Array
): string {
    if (bytes.length === 0) {
        return "";
    }

    let output = "";

    for (let offset = 0; offset < bytes.length; offset += 4) {
        const remaining = Math.min(4, bytes.length - offset);
        let value = 0;

        for (let index = 0; index < 4; index += 1) {
            value = value * 256 +
                (index < remaining ? bytes[offset + index] : 0);
        }

        if (remaining === 4 && value === 0) {
            output += "z";
            continue;
        }

        const encoded = new Array<string>(5);

        for (let index = 4; index >= 0; index -= 1) {
            encoded[index] = String.fromCharCode((value % 85) + 33);
            value = Math.floor(value / 85);
        }

        output += encoded.slice(0, remaining + 1).join("");
    }

    return output;
}

function decodeAscii85Bytes(
    value: string
): Uint8Array {
    let normalized = value.trim();

    const hasAdobeStart = normalized.startsWith("<~");
    const hasAdobeEnd = normalized.endsWith("~>");

    if (hasAdobeStart !== hasAdobeEnd) {
        throw new Error("The Ascii85 Adobe delimiters are incomplete.");
    }

    if (hasAdobeStart) {
        normalized = normalized.slice(2, -2);
    }

    normalized = normalized.replace(/\s+/g, "");

    if (!normalized) {
        return new Uint8Array();
    }

    const output: number[] = [];

    let group: number[] = [];

    const flushGroup = (
        finalGroup: boolean
    ): void => {
        if (group.length === 0) {
            return;
        }

        if (!finalGroup && group.length !== 5) {
            throw new Error("The Ascii85 group length is invalid.");
        }

        if (finalGroup && group.length === 1) {
            throw new Error("The Ascii85 final group is invalid.");
        }

        const originalLength = group.length;

        while (group.length < 5) {
            group.push(84);
        }

        let decodedValue = 0;

        for (const digit of group) {
            decodedValue = decodedValue * 85 + digit;
        }

        if (decodedValue > 0xffffffff) {
            throw new Error("The Ascii85 group is out of range.");
        }

        const block = [
            Math.floor(decodedValue / 0x1000000) & 255,
            Math.floor(decodedValue / 0x10000) & 255,
            Math.floor(decodedValue / 0x100) & 255,
            decodedValue & 255
        ];

        const outputLength = finalGroup ? originalLength - 1 : 4;
        output.push(...block.slice(0, outputLength));
        group = [];
    };

    for (const character of normalized) {
        if (character === "z") {
            if (group.length !== 0) {
                throw new Error('The Ascii85 "z" abbreviation must appear between groups.');
            }

            output.push(0, 0, 0, 0);
            continue;
        }

        const code = character.charCodeAt(0);

        if (code < 33 || code > 117) {
            throw new Error(`The input contains an invalid Ascii85 character: "${character}".`);
        }

        group.push(code - 33);

        if (group.length === 5) {
            flushGroup(false);
        }
    }

    flushGroup(true);
    return new Uint8Array(output);
}

const Z85_ALPHABET =
    "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ.-:+=^!/*?&<>()[]{}@%$#";

function encodeZ85Bytes(
    bytes: Uint8Array
): string {
    if (bytes.length === 0) {
        return "";
    }

    if (bytes.length % 4 !== 0) {
        throw new Error("Z85 encoding requires the input byte length to be divisible by 4.");
    }

    let output = "";

    for (let offset = 0; offset < bytes.length; offset += 4) {
        let value = bytes[offset] * 0x1000000 + bytes[offset + 1] * 0x10000 + bytes[offset + 2] * 0x100 + bytes[offset + 3];

        const block = new Array<string>(5);

        for (let index = 4; index >= 0; index -= 1) {
            block[index] = Z85_ALPHABET[value % 85];
            value = Math.floor(value / 85);
        }

        output += block.join("");
    }

    return output;
}

function decodeZ85Bytes(
    value: string
): Uint8Array {
    const normalized = value.replace(/\s+/g, "");

    if (!normalized) {
        return new Uint8Array();
    }

    if (normalized.length % 5 !== 0) {
        throw new Error("Z85 decoding requires the input length to be divisible by 5.");
    }

    const output = new Uint8Array(normalized.length / 5 * 4);
    let outputOffset = 0;

    for (let offset = 0; offset < normalized.length; offset += 5) {
        let decodedValue = 0;

        for (let index = 0; index < 5; index += 1) {
            const character = normalized[offset + index];
            const digit = Z85_ALPHABET.indexOf(character);

            if (digit < 0) {
                throw new Error(`The input contains an invalid Z85 character: "${character}".`);
            }

            decodedValue = decodedValue * 85 + digit;
        }

        if (decodedValue > 0xffffffff) {
            throw new Error("The Z85 group is out of range.");
        }

        output[outputOffset] = Math.floor(decodedValue / 0x1000000) & 255;
        output[outputOffset + 1] = Math.floor(decodedValue / 0x10000) & 255;
        output[outputOffset + 2] = Math.floor(decodedValue / 0x100) & 255;
        output[outputOffset + 3] = decodedValue & 255;
        outputOffset += 4;
    }

    return output;
}

function formatCharacterCount(length: number): string {
    return `${length} ${length === 1 ? "character" : "characters"}`;
}

function updateLiveModeButton(
    buttonId: string,
    enabled: boolean,
    toolName: string
): void {
    const button = maybeById<HTMLButtonElement>(buttonId);

    if (!button) {
        return;
    }

    button.textContent = `Live Mode: ${enabled ? "ON" : "OFF"}`;
    button.classList.toggle("primary", enabled);
    button.setAttribute("aria-pressed", String(enabled));

    const description = enabled ? `Disable automatic ${toolName} conversion` : `Enable automatic ${toolName} conversion`;
    button.title = description;
    button.setAttribute("aria-label", description);
}

function setControlDisabled(
    elementId: string,
    disabled: boolean
): void {
    const element = maybeById<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(elementId);

    if (element) {
        element.disabled = disabled;
    }
}
