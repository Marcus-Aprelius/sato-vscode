import { clearDocumentState } from "./vaultOpeners";

import type * as vscode from "vscode";
import type { VaultDocument } from "../types";

export function createVaultDocument(
    uri: vscode.Uri
): VaultDocument {
    const document: VaultDocument = {uri, dispose: () => { clearDocumentState(document); }};
    return document;
}
