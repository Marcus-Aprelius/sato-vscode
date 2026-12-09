import type { ClientEntry } from "./types";

export function isPasswordEditablePrivateKey(
    entry: ClientEntry
): boolean {
    const filePath = entry.values?.["File path"] || "";

    if (filePath.toLowerCase().endsWith(".bak")) {
        return false;
    }

    const normalizedPath = filePath.replace(/\\/g, "/").toLowerCase();
    const fileName = normalizedPath.split("/").at(-1) || "";
    const type = entry.values?.Type || "";
    const supportedExtension = [".pem", ".key", ".p8", ".pk8"].some(extension => normalizedPath.endsWith(extension));
    const privateKeyType = ["Private Key", "RSA Private Key", "EC Private Key"].includes(type);
    const supportedOpenSshKey = ["id_rsa","id_ecdsa", "id_ed25519"].includes(fileName);
    const supportedKeyStore = normalizedPath.endsWith(".jks") || normalizedPath.endsWith(".jceks");
    const supportedPkcs12 = normalizedPath.endsWith(".p12") || normalizedPath.endsWith(".pfx");
    const supportedAge = normalizedPath.endsWith(".age");
    const supportedOpenPgp = normalizedPath.endsWith(".gpg") || normalizedPath.endsWith(".pgp") || normalizedPath.endsWith(".asc");
    const supportedLuks = normalizedPath.endsWith(".luks");
    const luksContainer = ["LUKS Encrypted Container", "LUKS1 Encrypted Container", "LUKS2 Encrypted Container"].includes(type);

    return (
        (supportedExtension && privateKeyType) ||
        (supportedOpenSshKey && type === "OpenSSH Private Key") ||
        (normalizedPath.endsWith(".ppk") && type === "PuTTY Private Key") ||
        (supportedKeyStore && (type === "Java KeyStore" || type === "Java Cryptography Extension KeyStore")) ||
        (supportedPkcs12 && type === "PKCS#12 Container") ||
        (supportedAge && type === "age Encrypted File" && entry.values?.Protection === "Passphrase") ||
        (supportedOpenPgp && type === "OpenPGP Private Key") ||
        (supportedLuks && luksContainer)
    );
}
