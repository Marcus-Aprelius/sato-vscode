import type { ClientEntry } from "../types";

export interface CliCommand {
    title: string;
    command: string;
}

export interface CliCommandSet {
    workingDirectory: string;
    commands: CliCommand[];
}

export function getCliCommandSet(
    entry: ClientEntry
): CliCommandSet | undefined {
    const filePath = getEntryFilePath(entry);

    if (!filePath) {
        return undefined;
    }

    const workingDirectory = getDirectoryName(filePath);
    const fileName = getBaseName(filePath);
    const quotedFileName = quoteShellArgument(fileName);
    const extension = getFileExtension(fileName);
    const commands = getCommandsForExtension(extension, fileName, quotedFileName);

    if (commands.length === 0) {
        return undefined;
    }

    return { workingDirectory, commands};
}

export function getCliCommands(
    entry: ClientEntry
): CliCommand[] {
    return getCliCommandSet(entry)?.commands || [];
}

function getCommandsForExtension(
    extension: string,
    fileName: string,
    quotedFileName: string
): CliCommand[] {
    const lowerFileName = fileName.toLowerCase();

    if (lowerFileName.endsWith(".tar.gz") || lowerFileName.endsWith(".tgz")) {
        return [
            { title: "List archive contents", command: `tar -tvzf ${quotedFileName}` },
            { title: "Test archive integrity", command: `tar -tzf ${quotedFileName} > /dev/null` }
        ];
    }

    if (lowerFileName.endsWith(".tar.bz2") || lowerFileName.endsWith(".tbz2") || lowerFileName.endsWith(".tbz")) {
        return [
            { title: "List archive contents", command: `tar -tvjf ${quotedFileName}` },
            { title: "Test archive integrity", command: `tar -tjf ${quotedFileName} > /dev/null` }
        ];
    }

    if ( lowerFileName.endsWith(".tar.xz") || lowerFileName.endsWith(".txz")) {
        return [
            { title: "List archive contents", command: `tar -tvJf ${quotedFileName}` },
            { title: "Test archive integrity", command: `tar -tJf ${quotedFileName} > /dev/null` }
        ];
    }

    switch (extension) {
        case "zip":
        case "vsix":
            return [
                { title: "List package contents", command: `7z l ${quotedFileName}` },
                { title: "Show extension manifest", command: `7z x -so ${quotedFileName} extension/package.json` },
                { title: "Test package integrity", command: `7z t ${quotedFileName}` }
            ];
        case "7z":
        case "rar":
            return [
                { title: "List archive contents", command: `7z l ${quotedFileName}` },
                { title: "Test archive integrity", command: `7z t ${quotedFileName}` }
            ];

        case "tar":
            return [
                { title: "List archive contents", command: `tar -tvf ${quotedFileName}` }
            ];

        case "gz":
        case "gzip":
            return [
                { title: "Show compressed file information", command: `gzip -l ${quotedFileName}` }
            ];

        case "xz":
            return [
                { title: "Show compressed file information", command: `xz --list ${quotedFileName}` }
            ];

        case "bz2":
            return [
                { title: "Test file integrity", command: `bzip2 --test ${quotedFileName}` }
            ];

        case "deb":
            return [
                { title: "Show package information", command: `dpkg-deb --info ${quotedFileName}` },
                { title: "List package contents", command: `dpkg-deb --contents ${quotedFileName}` }
            ];

        case "rpm":
            return [
                { title: "Show package information", command: `rpm -qip ${quotedFileName}` },
                { title: "List package contents", command: `rpm -qlp ${quotedFileName}` }
            ];

        case "crt":
        case "cer":
            return [
                { title: "Show certificate information", command: `openssl x509 -in ${quotedFileName} -text -noout` }
            ];

        case "p12":
        case "pfx":
            return [
                { title: "Show PKCS#12 container information", command: `openssl pkcs12 -in ${quotedFileName} -info -noout`}
            ];

        case "pub":
            return [
                { title: "Show SSH public key fingerprint", command: `ssh-keygen -lf ${quotedFileName}` }
            ];

        case "jks":
        case "jceks":
            return [
                { title: "Show Java KeyStore information", command: `keytool -list -v -keystore ${quotedFileName}` }
            ];

        default:
            return [];
    }
}

function getEntryFilePath(
    entry: ClientEntry
): string {
    return (entry.values?.["File path"] || entry.values?.Path || "").trim();
}

function getDirectoryName(
    filePath: string
): string {
    const normalizedPath = filePath.replace(/\\/g, "/");
    const separatorIndex = normalizedPath.lastIndexOf("/");

    if (separatorIndex < 0) {
        return ".";
    }

    if (separatorIndex === 0) {
        return "/";
    }

    return normalizedPath.slice(0, separatorIndex);
}

function getBaseName(
    filePath: string
): string {
    const normalizedPath = filePath.replace(/\\/g, "/");
    return normalizedPath.split("/").pop() || normalizedPath;
}

function getFileExtension(
    fileName: string
): string {
    const separatorIndex = fileName.lastIndexOf(".");

    if (separatorIndex <= 0 || separatorIndex === fileName.length - 1) {
        return "";
    }

    return fileName.slice(separatorIndex + 1).toLowerCase();
}

function quoteShellArgument(
    value: string
): string {
    return `'${value.replace(/'/g, `'\\''`)}'`;
}

