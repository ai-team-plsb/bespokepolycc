(() => {
    'use strict';

    const initializePanel = (panel) => {
        if (panel.dataset.polyccSocialReady === 'true') {
            return;
        }

        const drawer = panel.querySelector('.polycc-social-panel__drawer');
        const closeButton = panel.querySelector('[data-polycc-social-close]');
        const networkButtons = Array.from(panel.querySelectorAll('[data-polycc-social-network]'));
        const views = Array.from(panel.querySelectorAll('[data-polycc-social-view]'));
        if (!drawer || !closeButton || !networkButtons.length || !views.length) {
            return;
        }

        panel.dataset.polyccSocialReady = 'true';
        let activeNetwork = panel.dataset.initialNetwork || '';

        const loadEmbed = (view) => {
            const iframe = view ? view.querySelector('iframe[data-src]') : null;
            if (!iframe || iframe.getAttribute('src')) {
                return;
            }

            iframe.setAttribute('src', iframe.dataset.src || '');
        };

        const selectNetwork = (network, openPanel = true) => {
            const selectedView = views.find((view) => view.dataset.polyccSocialView === network);
            if (!selectedView) {
                return;
            }

            activeNetwork = network;
            views.forEach((view) => {
                view.hidden = view !== selectedView;
            });
            networkButtons.forEach((button) => {
                const isActive = button.dataset.polyccSocialNetwork === network;
                button.classList.toggle('is-active', isActive);
                button.setAttribute('aria-current', isActive ? 'true' : 'false');
            });
            loadEmbed(selectedView);

            if (openPanel) {
                panel.classList.add('is-open');
                drawer.setAttribute('aria-hidden', 'false');
                networkButtons.forEach((button) => button.setAttribute('aria-expanded', 'true'));
            }
        };

        const closePanel = () => {
            panel.classList.remove('is-open');
            drawer.setAttribute('aria-hidden', 'true');
            networkButtons.forEach((button) => button.setAttribute('aria-expanded', 'false'));

            const fixedButton = panel.querySelector(`.polycc-social-panel__tabs [data-polycc-social-network="${activeNetwork}"]`);
            if (fixedButton) {
                fixedButton.focus();
            }
        };

        networkButtons.forEach((button) => {
            button.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                selectNetwork(button.dataset.polyccSocialNetwork || '');
            });
        });

        closeButton.addEventListener('click', (event) => {
            event.preventDefault();
            closePanel();
        });
        document.addEventListener('click', (event) => {
            if (panel.classList.contains('is-open') && !panel.contains(event.target)) {
                closePanel();
            }
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && panel.classList.contains('is-open')) {
                closePanel();
            }
        });

        selectNetwork(activeNetwork, false);
    };

    const initializeAll = () => {
        document.querySelectorAll('[data-polycc-social-panel]').forEach(initializePanel);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeAll, { once: true });
    } else {
        initializeAll();
    }

    document.addEventListener('polycc:social-panel:init', initializeAll);
})();
