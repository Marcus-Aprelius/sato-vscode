import { byId } from "../dom";
import { vscode } from "../globals";
import { closeModal, openModal } from "./modalLifecycle";

export function bindAboutModalActions(): void {
    byId("about-close").addEventListener("click", closeModal);
    byId("about-header-close").addEventListener("click", closeModal);
  
    byId("about-version-copy").addEventListener("click", () => {
        const version = byId<HTMLElement>("about-version-value").textContent?.trim() || "";
  
        if (!version) {
          return;
        }
  
        vscode.postMessage({type: "copyText", text: version});
    });
  
    byId<HTMLButtonElement>("about-check-updates").addEventListener("click", () => {
        const button = byId<HTMLButtonElement>("about-check-updates");
        const status = byId<HTMLElement>("about-update-status");
        const buttonLabel = button.querySelector("span:last-child");

        button.disabled = true;

        if (buttonLabel) {
            buttonLabel.textContent = "Checking…";
        }

        status.hidden = false;
        status.classList.remove("success", "available", "error");
        status.textContent = "Checking for updates…";
        vscode.postMessage({type: "checkUpdate"});
    });
}

export function openAboutTab(): void {
    openModal("about-modal");
}
