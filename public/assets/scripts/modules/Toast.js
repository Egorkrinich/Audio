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
        this.toast = document.querySelector('#toast')


        this.state = {
            isMobile: window.USER_CONFIG.isMobile,
            isIssuesOpened: false,
            hasIssues: null,
        }

        this.closeTime    = this.state.isMobile ? 5000 : 3000;
        this.closeTimeout = null

        this.initListeners()
    }
    initListeners() {
        window.addEventListener('toast', (e) => {
            const response = e.detail;

            this.setMessage(response)
        })
        this.toast.addEventListener('pointerdown', (e) => {
            const btn = e.target.closest(`[${this.attributes.btn}]`)
            if (!btn) return;

            const attr = btn.getAttribute(this.attributes.btn)

            switch (attr) {
                case 'more':
                    if (!this.state.hasIssues) return;
                    const issues = this.toast.querySelector(`[${this.attributes.el}="issues"]`)

                    if (issues.style.maxHeight) {

                        this.state.isIssuesOpened = false;
                        btn.textContent = 'show more';
                        issues.style.maxHeight = null;
                        this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
                    } else {

                        this.state.isIssuesOpened = true;
                        btn.textContent = 'hide';
                        issues.style.maxHeight = issues.scrollHeight + 'px';
                    }
                break;
            }  
        })
        if (!this.state.isMobile) {

            this.toast.addEventListener('mouseenter', () => {
                clearTimeout(this.closeTimeout)
                this.closeTimeout = null;
                
                this.toast.addEventListener('mouseleave', () => {
                    clearTimeout(this.closeTimeout) 
                    this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
                }, {once: true})
            })

        }
    }
    setMessage({status, message, success, errors = [], warnings = []}) {
        const lengths = {};
        lengths['errors']   = Array.isArray(errors) ? errors.length : Object.keys(errors).length;
        lengths['warnings'] = Array.isArray(warnings) ? warnings.length : Object.keys(warnings).length;
        this.state.hasIssues = lengths['errors'] > 0 || lengths['warnings'] > 0;

        this.toast.style.borderColor = status && this.state.hasIssues ? 
        this.colors['warning'] : this.colors[status]

        message += '<br>';
        message += success > 0 ? `success: ${success} ` : '';
        if (!this.state.hasIssues) {
            this.toast.innerHTML = Templates.toast(message)
            this.openToast();
            return
        }
        
        const issues = [];
        Object.entries({errors, warnings}).forEach(([key, list]) => {
            if (!list) return
            const length = lengths[key];
            if (length <= 0) return;
            message += `${key}: ${length} `;

            const title = key.charAt(0).toUpperCase() + key.slice(1);
            issues.push({ title: title, items: list, length: length })
        })         

        this.toast.innerHTML = Templates.toast(message, issues)
        this.openToast();
    }
    openToast() {
        this.toast.classList.add('active')

        this.closeTimeout = setTimeout(() => this.closeToast(), this.closeTime)
    }
    closeToast() {
        this.closeTimeout = null
        if (this.state.isIssuesOpened) return
        this.toast.classList.remove('active')
        this.toast.style.borderColor = 'transparent'
        this.toast.innerHTML = ''
    }
}