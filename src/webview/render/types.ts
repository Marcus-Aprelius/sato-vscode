export type AppTheme = | "vscode" | "dark" | "gray" | "light";
export type Base64DefaultFormat = | "base64url" | "base64" | "base64-mime" | "base32" | "base32hex"
                                  | "base32-crockford" | "base58-bitcoin" | "ascii85" | "z85" | "hex";
export type YamlJsonIndentation = | "spaces-2" | "spaces-4" | "tabs";
export type FileCategoryFilter = | "all" | "vaults" | "archives" | "ssh" | "crypto";
export type Base64DefaultOperation = | "encode" | "decode";
export type YamlJsonDefaultOperation = | "yaml-to-json" | "json-to-yaml";
export type DefaultUuidType = | "nil" | "max" | "v1" | "v3" | "v4" | "v5" | "v6" | "v7" | "v8";

export interface Settings {
    autoLockTimeout: number;
    clipboardClearTimeout: number;
    passwordGeneratorLength: number;
    defaultUuidType: DefaultUuidType;
    confirmBeforeDelete: boolean;
    showPasswordsByDefault: boolean;
    showEmptyValuesByDefault: boolean;
    showStatusBar: boolean;
    createArchiveBackups: boolean;
    base64DefaultFormat: Base64DefaultFormat;
    yamlJsonIndentation: YamlJsonIndentation;
    theme: AppTheme;
    fileCategoryFilters: FileCategoryFilter[];
    base64DefaultOperation: Base64DefaultOperation;
    yamlJsonDefaultOperation: YamlJsonDefaultOperation;
}

export interface SupportedFileListItem {
    fileName: string;
    filePath: string;
    category: Exclude<FileCategoryFilter, "all">;
    selected: boolean;
    entryCount?: number;
    encrypted?: boolean;
    formatLabel?: string;
    editable?: boolean;
    passwordEditable?: boolean;
    backup?: boolean;
}

export type ArchiveListItem = SupportedFileListItem;
