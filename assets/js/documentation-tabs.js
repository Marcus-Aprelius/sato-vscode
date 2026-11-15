"use strict";

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-install-tabs]").forEach((tabs) => {
        const buttons = Array.from(tabs.querySelectorAll("[role='tab']"));
        const panels = Array.from(tabs.querySelectorAll("[role='tabpanel']"));

        const activateTab = (button, moveFocus = false) => {
            const selectedTab = button.dataset.tab;

            buttons.forEach((item) => {
                const active = item === button;
                item.classList.toggle("is-active", active);
                item.setAttribute("aria-selected", String(active));
                item.tabIndex = active ? 0 : -1;
            });

            panels.forEach((panel) => {
                const active = panel.dataset.panel === selectedTab;
                panel.classList.toggle("is-active", active);
                panel.hidden = !active;
            });

            if (moveFocus) {
                button.focus();
            }
        };

        buttons.forEach((button, index) => {
            button.addEventListener("click", () => activateTab(button));

            button.addEventListener("keydown", (event) => {
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                    return;
                }

                event.preventDefault();
                let nextIndex = index;

                if (event.key === "ArrowRight") {
                    nextIndex = (index + 1) % buttons.length;
                }

                if (event.key === "ArrowLeft") {
                    nextIndex = (index - 1 + buttons.length) % buttons.length;
                }

                if (event.key === "Home") {
                    nextIndex = 0;
                }

                if (event.key === "End") {
                    nextIndex = buttons.length - 1;
                }

                activateTab(buttons[nextIndex], true);
            });
        });
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const layout = document.querySelector(".docs-layout");
    const toggle = document.getElementById("docs-sidebar-toggle");

    if (!layout || !toggle) {
        return;
    }

    const setCollapsed = (collapsed) => {
        layout.classList.toggle("is-sidebar-collapsed", collapsed);
        toggle.setAttribute("aria-expanded", String(!collapsed));
        toggle.setAttribute(
            "aria-label",
            collapsed ? "Expand table of contents" : "Collapse table of contents"
        );
        toggle.title = collapsed ? "Expand table of contents" : "Collapse table of contents";
    };

    toggle.addEventListener("click", () => {
        setCollapsed(!layout.classList.contains("is-sidebar-collapsed"));
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.querySelector(".docs-sidebar");

    if (!sidebar) {
        return;
    }

    document.querySelectorAll(".docs-toc a[href^='#']").forEach((link) => {
        link.addEventListener("click", (event) => {
            const href = link.getAttribute("href");

            if (!href) {
                return;
            }

            const target = document.querySelector(href);

            if (!target) {
                return;
            }

            event.preventDefault();
            const sidebarScrollTop = sidebar.scrollTop;

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

            window.history.replaceState(null, "", href);

            sidebar.scrollTop = sidebarScrollTop;
        });
    });
});

document.addEventListener("DOMContentLoaded", () => {
    const lightbox = document.getElementById("image-lightbox");
    const lightboxImage = document.getElementById("image-lightbox-img");
    const closeButton = document.getElementById("image-lightbox-close");

    if (!lightbox || !lightboxImage || !closeButton) {
        return;
    }

    document.querySelectorAll(".docs-image").forEach((image) => {
        image.style.cursor = "zoom-in";

        image.addEventListener("click", () => {
            lightboxImage.src = image.src;
            lightboxImage.alt = image.alt;
            lightbox.hidden = false;
            document.body.style.overflow = "hidden";
        });
    });

    const closeLightbox = () => {
        lightbox.hidden = true;
        document.body.style.overflow = "";
    };

    closeButton.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeLightbox();
        }
    });
});
