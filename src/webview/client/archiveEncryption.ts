import type { GroupView } from "../../vault";

export function hasEncryptedArchiveEntries(
    root: GroupView
): boolean {
    const walk = (group: GroupView): boolean => {
        for (const entry of group.entries) {
            if (entry.values?.Encrypted === "Yes") {
                return true;
            }
        }

        return group.groups.some(walk);
    };

    return walk(root);
}
