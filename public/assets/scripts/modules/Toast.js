import { Templates } from "../Templates.js";

export default class Toast {
    colors = {
        true: '#00ff0d',
        false: '#ff0000',
        warning: '#ffbb00',
    }
    attributes = {
        el:  'data-toast',
        btn: 'data-toast-btn'
    }
    constructor() {
        this.container = document.querySelector('#toast')

        this.isMobile = window.USER_CONFIG.isMobile;


        this.closeTime    = this.isMobile ? 5000 : 3000;
        this.closeTimeout = null

        this.hasIssues = undefined;

        this.status = {
            isIssuesOpened: false,
        }

        this.initListeners()
    }
    initListeners() {
        window.addEventListener('toast', (e) => {
            const response = e.detail;

            this.setMessage(response)
        })
        this.container.addEventListener('pointerdown', (e) => {
            const btn = e.target.closest(`[${this.attributes.btn}]`)
            if (!btn) return;

            const attr = btn.getAttribute(this.attributes.btn)

            switch (attr) {
                case 'more':
                    if (!this.hasIssues) return;
                    const issues = this.container.querySelector(`[${this.attributes.el}="issues"]`)

                    if (issues.style.maxHeight) {

                        this.status.isIssuesOpened = false;
                        btn.textContent = 'show more';
                        issues.style.maxHeight = null;
                        this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
                    } else {

                        this.status.isIssuesOpened = true;
                        btn.textContent = 'hide';
                        issues.style.maxHeight = issues.scrollHeight + 'px';
                    }
                break;
            }
            
        })
        if (!this.isMobile) {
            this.container.addEventListener('mouseenter', () => {
                clearTimeout(this.closeTimeout)
                this.closeTimeout = null;
                
                this.container.addEventListener('mouseleave', () => {
                    clearTimeout(this.closeTimeout) 
                    this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
                }, {once: true})
            })

        }
    }
    setMessage({ success, message, errors = {}, warnings = {}}) {
        const hasErrors   = Object.keys(errors)?.length > 0;
        const hasWarnings = Object.keys(warnings)?.length > 0;
        this.hasIssues = hasErrors || hasWarnings;

        this.container.style.borderColor = success && this.hasIssues ? 
        this.colors['warning'] : this.colors[success]

        if (!this.hasIssues) {
            this.container.innerHTML = Templates.toast(message)
            this.openToast();
            return
        }
        
        message += '<br>but ';
        const issues = [];

        Object.entries({errors, warnings}).forEach(([key, list]) => {
            if (!list) return
            const length = Object.keys(list).length;
            if (length <= 0) return;

            const title = key.charAt(0).toUpperCase() + key.slice(1);
            issues.push({ title: title, items: list, length: length })
        }) 

        const issuesMessage = issues.map((issue) => {
        let title = issue.title;

        if (issue.length === 1) title = title.slice(0, -1);
        return `${issue.length} <b>${title}</b>`;
        })

        message += issuesMessage.join(' and ')

        this.container.innerHTML = Templates.toast(message, issues)
        this.openToast();
    }
    openToast() {
        this.container.classList.add('active')

        this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
    }
    closeToast() {
        this.closeTimeout = null
        if (this.status.isIssuesOpened) return
        this.container.innerHTML = ''
        this.container.classList.remove('active')
        this.container.style.borderColor = 'transparent'
    }
}