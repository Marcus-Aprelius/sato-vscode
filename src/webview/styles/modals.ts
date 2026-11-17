export const MODAL_STYLES = `
.modal-backdrop {
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.5);
    z-index: 900;
    align-items: center;
    justify-content: center;
}

.modal-backdrop.open {display: flex;}

.modal {
    display: none;
    background: var(--vscode-editor-background);
    border: 1px solid var(--vscode-panel-border);
    border-radius: 4px;
    width: min(480px, 92vw);
    max-height: 90vh;
    flex-direction: column;
    box-shadow: 0 10px 30px rgba(0,0,0,0.4);
}

.modal.open {display: flex;}
.modal-title {padding: 10px 14px; font-weight: 600; border-bottom: 1px solid var(--vscode-panel-border);}
.modal-title-with-close {display: flex; align-items: center; justify-content: space-between; gap: 12px;}
.modal-title-with-close > div {min-width: 0;}

.converter-modal > .modal-title,
.settings-modal > .modal-title,
.generator-modal > .modal-title { border-bottom: none;}

.modal-body {padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; overflow-y: auto;}
.modal-body label {display: flex; flex-direction: column; gap: 4px; font-size: 0.9em; color: var(--vscode-descriptionForeground);}
.modal-body label.checkbox {flex-direction: row; align-items: center; color: var(--vscode-foreground);}
.modal-body input[type=text],
.modal-body input[type=password],

.modal-body textarea {
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border, transparent);
    padding: 5px 8px;
    font: inherit;
}

.modal-body .row {display: flex; gap: 6px;}
.modal-body .row input[type=text],
.modal-body .row input[type=password] {flex: 1;}
.modal-footer {padding: 10px 14px; display: flex; justify-content: flex-end; gap: 8px; border-top: 1px solid var(--vscode-panel-border);}

.strength {display: flex; align-items: center; gap: 6px; height: 14px;}
.strength-bar {height: 4px; flex: 1; background: var(--vscode-input-border, #444); border-radius: 2px; overflow: hidden; position: relative;}
.strength-bar::after {content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: var(--pct, 0%); background: var(--color, #888); transition: width 0.15s ease;}

.strength span {font-size: 0.8em; color: var(--vscode-descriptionForeground); min-width: 60px;}

.generator-password-result {display: block;}
.generator-password-result-row {display: block; width: 100%; min-width: 0; box-sizing: border-box;}
.generator-password-result-row #gen-output {display: block; width: 100%; min-width: 0; box-sizing: border-box;}

.generator-password-strength {
    display: grid;
    grid-template-columns: minmax(0, 1fr) max-content;
    align-items: center;
    gap: 6px;
    width: 100%;
    height: 14px;
    box-sizing: border-box;
}

.generator-password-strength .strength-bar {width: 100%; min-width: 0;}
.generator-password-strength span {width: auto; min-width: 0; margin: 0; padding: 0; line-height: 14px; white-space: nowrap;}
.generator-password-buttons {display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-width: 0;}
.generator-password-buttons-right {display: flex; align-items: center; gap: 8px; margin-left: auto;}
.generator-password-buttons #gen-regen {min-width: 76px;}
.generator-password-buttons #gen-copy,
.generator-password-buttons #gen-show-qr {min-width: 76px;}

#generator-password-content > label:first-child,
#generator-password-content .generator-password-result,
#generator-password-content .generator-password-buttons {width: 100%; box-sizing: border-box;}

.unlock-password-field {position: relative; display: flex; align-items: center;}
.unlock-password-field input {width: 100%; padding-right: 52px;}

.keyboard-layout-indicator {position: absolute; right: 8px; top: 50%; transform: translateY(-50%); font-size: 11px; line-height: 1; color: var(--vscode-descriptionForeground); pointer-events: none; user-select: none;}
.keyboard-layout-indicator.ru {color: var(--vscode-charts-yellow);}
.keyboard-layout-indicator.eng {color: var(--vscode-textLink-foreground);}

.capslock-warning {color: var(--vscode-errorForeground); font-size: 12px; margin-top: -4px; white-space: nowrap; padding-right: 12px;}
.unlock-modal-footer {align-items: center; justify-content: space-between;}
.unlock-modal-actions {display: flex; gap: 8px; margin-left: auto;}

.converter-columns {display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0;}
.converter-section:first-child {padding-right: 15px; border-right: 1px solid var(--vscode-panel-border);}
.converter-section:last-child {padding-left: 15px;}
.converter-source-actions .btn,
.converter-section {min-width: 0;}
.converter-source-actions .btn:hover,
.converter-section-header h3 {margin: 0;}
.converter-label {color: var(--vscode-descriptionForeground);}
.converter-section .converter-field:last-child {border-bottom: none;}
.converter-section h3 {margin: 0 0 12px; font-size: 1em; font-weight: 600;}
.converter-copy-btn {width: 28px; min-width: 28px; height: 28px; margin: 0;}

.converter-modal {width: min(720px, 92vw); height: 440px; min-width: min(560px, 92vw); min-height: 360px; max-width: 96vw; max-height: 94vh; resize: both; overflow: hidden;}
.converter-value {min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere;}
.converter-path-row {display: flex; align-items: center; gap: 6px; width: 100%; min-width: 0;}
.converter-browse-btn {flex: 0 0 72px; width: 72px; min-width: 72px; padding: 5px 6px; border: 1px solid var(--vscode-widget-border);}
.converter-section-header .btn {min-width: 72px; border: 1px solid var(--vscode-widget-border);}
.converter-section-header .btn:hover {border-color: var(--vscode-focusBorder); background: var(--vscode-list-hoverBackground);}

.converter-hash {font-family: var(--vscode-editor-font-family); font-size: 0.9em; word-break: break-all;}
.converter-browse-btn:hover {border-color: var(--vscode-focusBorder); background: var(--vscode-list-hoverBackground);}
.converter-section-hint {margin-top: 3px; color: var(--vscode-descriptionForeground); font-size: 0.85em; font-weight: 400;}
.converter-section-header {display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px;}
.converter-file-name-row {display: grid; grid-template-columns: minmax(0, 1fr) 28px; align-items: center; gap: 6px; width: 100%; min-width: 0;}
.converter-field {display: grid; grid-template-columns: 60px minmax(0, 1fr); gap: 8px; padding: 5px 0; border-bottom: 1px solid var(--vscode-panel-border);}
.converter-field-copy {grid-template-columns: 60px minmax(0, 1fr) 24px;}
.converter-field-copy .icon-btn {width: 24px; min-width: 24px; height: 22px; margin: 0;}

.modal-body .converter-input-field,
.modal-body .converter-input-field > select,
.modal-body .converter-input-field > input,

.modal-body label.converter-input-field > select,
.modal-body label.converter-input-field {display: grid; grid-template-columns: 80px minmax(0, 1fr); align-items: center; gap: 10px; margin-bottom: 12px; color: var(--vscode-descriptionForeground);}
.modal-body label.converter-input-field > input {width: 100%; min-width: 0; margin: 0; padding: 5px 8px; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border, transparent); font: inherit;}

.modal-body .converter-path-row input {
    flex: 1 1 auto;
    width: 0;
    min-width: 0;
    margin: 0;
    padding: 5px 8px;
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border, transparent);
    font: inherit;
}

.settings-tabs {display: flex; gap: 0; padding: 0; border-top: none; border-bottom: 1px solid var(--vscode-panel-border);}

.settings-tab {
    padding: 7px 12px;
    background: transparent;
    color: var(--vscode-descriptionForeground);
    border: 1px solid var(--vscode-widget-border);
    border-bottom: 2px solid transparent;
    border-radius: 3px 3px 0 0;
    cursor: pointer;
    font: inherit;
}

.settings-tab + .settings-tab {margin-left: 0px;}
.settings-tab:hover {color: var(--vscode-foreground); background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder);}
.settings-tab.active {color: var(--vscode-foreground); background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder); border-bottom-color: var(--vscode-focusBorder);}

.settings-tab-content {flex: 1;}
.settings-modal {width: min(460px, 92vw); height: 440px; max-height: 90vh;}
.settings-modal .settings-tab-content {flex: 1; min-height: 0; overflow-y: auto; padding-top: 0;}
.settings-modal .settings-tab-content > h3 {margin: 6px 0 6px;}
.settings-modal .settings-tab-content > h3:first-child {margin-top: 0;}
.settings-number-row select {width: 140px; min-width: 140px; padding: 4px 6px; }
.settings-section-separator {width: 100%; height: 1px; margin: 3px 0; background: var(--vscode-panel-border);}
.modal-body label.settings-number-row {display: grid; grid-template-columns: minmax(0, 1fr) 140px; align-items: center; gap: 12px;}
.settings-number-row input[type="number"] {width: 100px; min-width: 100px; justify-self: end;}

#settings-content-password-generator .settings-number-row {display: grid; grid-template-columns: minmax(0, 1fr) 174px; align-items: center; gap: 12px;}
#settings-content-password-generator #s-genlen,
#settings-content-password-generator #s-default-uuid-type {width: 174px; min-width: 174px; max-width: 174px; box-sizing: border-box; justify-self: end;}

.converter-file-name-row > input {
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 5px 8px;
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border, transparent);
    font: inherit;
}

.modal-body select {
    background: var(--vscode-dropdown-background);
    color: var(--vscode-dropdown-foreground);
    border: 1px solid var(--vscode-dropdown-border);
    padding: 5px 8px;
    font: inherit;
}

.modal-body select:focus {border-color: var(--vscode-focusBorder); outline: none;}
.converter-section:first-child .converter-section-hint {margin-top: -10px;}
.converter-tabs {display: flex; gap: 0; padding: 0 0 0 0px; border-bottom: 1px solid var(--vscode-panel-border);}

.converter-tab {
    padding: 7px 12px;
    background: transparent;
    color: var(--vscode-descriptionForeground);
    border: 1px solid var(--vscode-widget-border);
    border-bottom: 2px solid transparent;
    border-radius: 3px 3px 0 0;
    cursor: pointer;
    font: inherit;
}

.converter-tab + .converter-tab {margin-left: 0px;}
.converter-tab:hover {color: var(--vscode-foreground); background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder);}

.converter-tab.active {
    color: var(--vscode-foreground);
    background: var(--vscode-list-hoverBackground);
    border-color: var(--vscode-focusBorder);
    border-bottom-color: var(--vscode-focusBorder);
}
.converter-title {display: flex; align-items: flex-start; gap: 8px;}
.converter-title .toolbar-logo {position: relative; top: 2px;}
.converter-title-icon {width: 16px; height: 16px; object-fit: contain;}
.converter-title img {margin-top: 3px;}

.converter-modal-body {flex: 1; min-width: 0; min-height: 0; overflow: hidden;}

#converter-file-content,
#converter-base64-content,
#converter-yaml-json-content {height: 100%; min-height: 0;}

#converter-base64-content,
#converter-yaml-json-content {flex: 1; flex-direction: column; gap: 12px; min-width: 0;}
#converter-yaml-json-content .base64-columns {height: 100%;}

.base64-toolbar {display: flex; align-items: end; gap: 12px;}
.modal-body label.base64-option {display: flex; flex-direction: column; gap: 4px; min-width: 170px; color: var(--vscode-descriptionForeground);}
.base64-option select {width: 100%;}
.base64-swap-btn {min-width: 38px; width: 38px; height: 28px; padding: 0; font-size: 18px;}
.base64-columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    flex: 1;
    gap: 0;
    width: 100%;
    min-width: 0;
    min-height: 0;
}
.base64-section {display: flex; flex-direction: column; min-width: 0; min-height: 0;}
.base64-section:first-child {padding-right: 14px; border-right: 1px solid var(--vscode-panel-border);}
.base64-section:last-child {padding-left: 14px;}
.base64-section-header {display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;}
.base64-section-header h3 {margin: 0; font-size: 1em; font-weight: 600; }
.base64-section-actions {display: flex; gap: 6px;}
.base64-section-header .btn {min-width: 64px; border: 1px solid var(--vscode-widget-border);}
.base64-section-header .btn:hover {border-color: var(--vscode-focusBorder); background: var(--vscode-list-hoverBackground);}

.base64-textarea {
    box-sizing: border-box;
    flex: 1 1 auto;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 120px;
    resize: none;
    padding: 8px;
    background: var(--vscode-input-background);
    color: var(--vscode-input-foreground);
    border: 1px solid var(--vscode-input-border, transparent);
    font-family: var(--vscode-editor-font-family);
    font-size: var(--vscode-editor-font-size);
    line-height: 1.45;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}

.base64-textarea:focus {border-color: var(--vscode-focusBorder); outline: none;}
.base64-textarea[readonly] {background: var(--vscode-editor-background, var(--vscode-input-background));}
.base64-character-count {
    flex: 0 0 auto;
    min-height: 18px;
    margin-top: 5px;
    color: var(--vscode-descriptionForeground);
    font-size: 0.85em;
    line-height: 18px;
    text-align: right;
}
.base64-message {flex: 0 0 auto; min-height: 20px; margin-top: 2px; color: var(--vscode-descriptionForeground); font-size: 0.9em; line-height: 1.4;}
.base64-error {color: var(--vscode-errorForeground); font-size: 0.9em;}
.converter-modal-title {display: flex; align-items: center; width: 100%; gap: 12px;}
.converter-modal-title-content {display: flex; align-items: center; flex: 1; gap: 8px; min-width: 0;}
.converter-modal-title-content .toolbar-logo {flex: 0 0 auto; margin: 0;}

.converter-close-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: 28px;
    height: 26px;
    margin-left: auto;
    padding: 0;
    background: transparent;
    color: var(--vscode-icon-foreground);
    border: none;
    border-radius: 3px;
    cursor: pointer;
}

.converter-close-button:hover {background: var(--vscode-toolbar-hoverBackground, var(--vscode-list-hoverBackground));}
.converter-close-button:focus-visible {outline: 1px solid var(--vscode-focusBorder); outline-offset: 1px;}
.converter-close-button .codicon {font-size: 16px;}

.archive-password-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 34px 90px;
    align-items: stretch;
    gap: 6px;
    width: 100%;
}
.archive-password-input {flex: 1; min-width: 0;}
.archive-password-input input {width: 100%; min-width: 0;}
.archive-password-toggle {flex: 0 0 34px; width: 34px; min-width: 34px; padding: 0; display: inline-flex; align-items: center; justify-content: center;}
.archive-password-toggle .codicon {font-size: 16px;}
.archive-password-action-spacer {width: 90px; min-width: 90px; visibility: hidden; pointer-events: none;}
#archive-password-generate {flex: 0 0 auto; width: 90px; min-width: 90px;}

.archive-password-strength-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 34px 90px;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-height: 20px;
}

.archive-password-strength-row .strength {grid-column: 1; width: 100%; min-width: 0; margin: 0;}
.archive-password-strength-row .strength-bar {min-width: 0;}
.archive-password-toggle-spacer {grid-column: 2; width: 34px; min-width: 34px; visibility: hidden;}
.archive-password-strength-row
.archive-password-action-spacer {grid-column: 3;}

#converter-qr-content {flex: 1; width: 100%; min-width: 0; min-height: 0;}
#converter-qr-content .base64-columns {height: 100%;}

.qr-preview {
    display: flex;
    flex: 1;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    min-height: 0;
    padding: 12px;
    overflow: hidden;
    background: #ffffff;
    border: 1px solid var(--vscode-panel-border);
    border-radius: 4px;
}

.qr-preview-image {
    display: block;
    width: auto;
    height: auto;
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
}

.qr-preview .empty {color: #555555; text-align: center;}

.password-generator-footer {justify-content: space-between;}
.password-generator-actions {display: flex; align-items: center; gap: 8px;}
.password-generator-footer #gen-close {margin-left: auto;}

.generator-modal {width: min(560px, 94vw); min-height: 430px; max-height: 90vh;}

#gen-output {font-family: var(--vscode-editor-font-family); font-size: var(--vscode-editor-font-size);}
.generator-tabs {display: flex; gap: 0; padding: 0; border-bottom: 1px solid var(--vscode-panel-border);}
.generator-tab {padding: 7px 12px; background: transparent; color: var(--vscode-descriptionForeground); border: 1px solid var(--vscode-widget-border); border-bottom: 2px solid transparent; border-radius: 3px 3px 0 0; cursor: pointer; font: inherit;}
.generator-tab + .generator-tab {margin-left: 0;}
.generator-tab:hover {color: var(--vscode-foreground); background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder);}
.generator-tab.active {color: var(--vscode-foreground); background: var(--vscode-list-hoverBackground); border-color: var(--vscode-focusBorder); border-bottom-color: var(--vscode-focusBorder);}
.generator-tab-content {flex: 1; min-height: 0; overflow-y: auto;}

.modal-body .uuid-option-row {
    display: grid;
    grid-template-columns: 150px minmax(0, 1fr);
    align-items: center;
    gap: 12px;
}

.uuid-main-options-row,
.uuid-namespace-name-row {
    display: grid;
    grid-template-columns: 78px 110px 122px minmax(0, 1fr);
    align-items: center;
    column-gap: 8px;
    width: 100%;
    min-width: 0;
}

.uuid-main-options-row > label,
.uuid-namespace-name-row > label {display: block; width: auto; margin: 0; white-space: nowrap;}

.uuid-main-options-row label[for="uuid-count"] {grid-column: 1; grid-row: 1;}
.uuid-main-options-row #uuid-count {grid-column: 2; grid-row: 1; width: 110px; min-width: 110px; max-width: 110px; box-sizing: border-box;}
.uuid-main-options-row label[for="uuid-type"] {grid-column: 3; grid-row: 1; justify-self: end; margin: 0;}
.uuid-main-options-row #uuid-type {grid-column: 4; grid-row: 1; width: 100%; min-width: 0; box-sizing: border-box;}

.uuid-namespace-name-row label[for="uuid-namespace"] {grid-column: 1; grid-row: 1;}
.uuid-namespace-name-row #uuid-namespace {grid-column: 2; grid-row: 1; width: 110px; min-width: 110px; max-width: 110px; box-sizing: border-box;}
.uuid-namespace-name-row label[for="uuid-name"] {grid-column: 3; grid-row: 1; justify-self: end; margin: 0;}
.uuid-namespace-name-row #uuid-name {grid-column: 4; grid-row: 1; width: 100%; min-width: 0; box-sizing: border-box;}

.uuid-option-row input,
.uuid-option-row select {min-width: 0; box-sizing: border-box;}

#uuid-custom-namespace {width: 100%; min-width: 0; box-sizing: border-box;}
.uuid-output {display: block; width: 100%; min-width: 0; min-height: 150px; resize: vertical; box-sizing: border-box; font-family: var(--vscode-editor-font-family); line-height: 1.5; white-space: pre;}
#uuid-error {margin-top: 2px;}

.crypto-unlock-password-row {display: grid; grid-template-columns: minmax(0, 1fr) 36px; gap: 8px; align-items: center;}
.crypto-unlock-password-input {min-width: 0;}
.crypto-unlock-password-row .archive-password-toggle {width: 32px; height: 32px; margin: 0;}

.unlock-password-row {display: grid; grid-template-columns: minmax(0, 1fr) 36px; gap: 8px; align-items: center;}
.unlock-password-input {min-width: 0;}
.unlock-password-row .archive-password-toggle {width: 32px; height: 32px; margin: 0;}

.uuid-generator-buttons {display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-width: 0;}
.uuid-generator-buttons-right {display: flex; align-items: center; gap: 8px; margin-left: auto;}
.uuid-generator-buttons #uuid-regenerate {min-width: 76px;}
.uuid-generator-buttons #uuid-show-qr,
.uuid-generator-buttons #uuid-copy,
.uuid-generator-buttons #uuid-save-txt {min-width: 76px;}

`;
