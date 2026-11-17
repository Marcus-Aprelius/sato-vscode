export const ABOUT_STYLES = `
.about-logo {display: block; width: 96px; height: 96px; object-fit: contain; margin: 0 auto 8px; }

.about-supports { box-sizing: border-box; width: 100%; max-width: none; margin: 0; padding: 0; text-align: left; line-height: 1.25; color: var(--vscode-descriptionForeground);}
.about-supports-title {margin-bottom: 2px; text-align: left;}
.about-supports-row {display: grid; grid-template-columns: 76px minmax(0, 1fr); column-gap: 6px; align-items: start; text-align: left;}
.about-supports strong {color: var(--vscode-foreground); font-weight: 600;}
.about-supports span {min-width: 0; overflow-wrap: anywhere;}

.about-modal {position: relative; top: -14px; width: 550px; height: 435px; max-width: calc(100vw - 32px); max-height: calc(100vh - 32px);}
.about-modal > .modal-body {flex: 1; min-height: 0;}
.about-modal > .modal-title {border-bottom: none;}

.about-combined-content {display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: 0; min-height: 0; padding: 8px 10px 6px; overflow-y: auto;}
.about-summary {display: grid; grid-template-columns: 96px minmax(0, 1fr); align-items: start; column-gap: 14px; width: 100%; min-width: 0; margin-bottom: -6px;}
.about-combined-logo {width: 96px; height: 96px; justify-self: start; object-fit: contain; transform: translateY(-6px);}
.about-summary-details {display: flex; flex-direction: column; align-items: stretch; gap: 8px; box-sizing: border-box; width: 100%; min-width: 0;}

.about-description {width: 100%; min-width: 0; line-height: 1.35; color: var(--vscode-foreground);}
.about-version {display: grid; grid-template-columns: minmax(0, 1fr) 186px; align-items: start; gap: 12px; width: 100%; min-width: 0;}
.about-version-value {display: flex; align-items: center; gap: 6px; min-width: 0; padding-top: 6px;}
.about-version-value > span {min-width: 0; white-space: nowrap;}
.about-version .icon-btn {flex: 0 0 auto; margin-left: 0;}

.about-update-control {position: relative; width: 186px; min-width: 186px;}
.about-check-updates {display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 100%; white-space: nowrap;}
.about-check-updates .codicon {flex: 0 0 auto;}
.about-check-updates:disabled {cursor: default; opacity: 0.7;}

.about-update-status {
    position: absolute;
    top: calc(100% + 5px);
    left: 0;
    z-index: 1;
    box-sizing: border-box;
    width: 100%;
    padding: 5px 7px;
    border-radius: 3px;
    font-size: 0.9em;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--vscode-descriptionForeground);
    background: var(--vscode-textBlockQuote-background);
    border-left: 3px solid var(--vscode-textBlockQuote-border);
}

.about-update-status[hidden] {display: none;}
.about-update-status.success {color: var(--vscode-testing-iconPassed); border-left-color: var(--vscode-testing-iconPassed);}
.about-update-status.available {color: var(--vscode-notificationsInfoIcon-foreground); border-left-color: var(--vscode-notificationsInfoIcon-foreground);}
.about-update-status.error {color: var(--vscode-notificationsWarningIcon-foreground); border-left-color: var(--vscode-notificationsWarningIcon-foreground); white-space: normal;}

.about-inline-link {padding: 0; background: transparent; color: var(--vscode-textLink-foreground); border: none; cursor: pointer; font: inherit; text-decoration: none;}
.about-inline-link:hover {color: var(--vscode-textLink-activeForeground); text-decoration: underline;}

.about-copyright {color: var(--vscode-descriptionForeground); white-space: nowrap;}
.about-copyright a {color: var(--vscode-textLink-foreground); text-decoration: none;}
.about-copyright a:hover {text-decoration: underline;}

.about-combined-separator {flex: 0 0 1px; width: 100%; height: 1px; margin: 0; background: var(--vscode-widget-border, var(--vscode-panel-border));}

.about-formats-title {flex: 0 0 auto; margin: 5px 0 3px; color: var(--vscode-foreground); font-weight: 600; text-align: center;}

.about-combined-formats {display: flex; flex-direction: column; gap: 4px; box-sizing: border-box; width: 100%; min-width: 0; margin: 0;}
.about-combined-formats .about-supports-row {display: grid; grid-template-columns: 82px minmax(0, 1fr); align-items: start; column-gap: 8px; width: 100%; min-width: 0;}
.about-combined-formats .about-supports-row span {min-width: 0; line-height: 1.4; overflow-wrap: anywhere;}

.about-formats-list {display: grid; grid-template-columns: minmax(0, 1fr); row-gap: 5px; min-width: 0; line-height: 1.3; color: var(--vscode-descriptionForeground);}
.about-formats-list > div {display: block; margin: 0; padding: 0; white-space: nowrap;}

.about-header-text {margin-left: -8px; margin-top: 0;}
.about-header {position: relative; top: -6px; margin-bottom: -6px;}

.format-link {color: var(--vscode-textLink-foreground); text-decoration: none;}
.format-link:hover {text-decoration: underline;}

@media (max-width: 480px) {
    .about-summary {grid-template-columns: 1fr; row-gap: 10px;}
    .about-combined-logo {justify-self: center;}
    .about-summary-details {text-align: left;}
    .about-version {grid-template-columns: 1fr;}
    .about-version-value {justify-content: center; padding-top: 0;}
    .about-update-control {width: 100%; min-width: 0;}
    .about-combined-formats .about-supports-row {grid-template-columns: 1fr; gap: 3px;}
}

`;
