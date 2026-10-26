import { Templates } from "../Templates.js"

export default class Context {
    types = {
        global: [
            {   
                value: 'Share',
                classes: ['context__share'],
                attrs: {
                    'data-context-menu-btn': 'share',
                }
            }
        ],
        publish: [
            {   
                value: 'Share',
                classes: ['context__share'],
                attrs: {
                    'data-context-menu-btn': 'share',
                }
            },
            {   
                value: 'Edit',
                classes: ['context__edit'],
                attrs: {
                    'data-context-menu-btn': 'edit',
                    'data-menu-btn': 'edit'
                }
            }
        ]
    }
    attributes = {
        btn: 'data-context-btn',
        menuBtn: 'data-context-menu-btn',
        id: 'data-context-id'
    }
    
    constructor() {
        this.content = null
        this.menu = document.querySelector('#context-menu')

        this.menuWidth = null
        this.menuHeight = null

        
        this.id = null
        
        this.status = {
            isInited: false,
            isActive: false,
        }
    }
    initListeners() {
        document.addEventListener('click', (e) => {
            const target = e.target
            const btn = target.closest(`[${this.attributes.btn}]`)
            if (btn) {
                e.stopPropagation()
                e.preventDefault()

                this.id = btn.getAttribute(this.attributes.id)
                this.MenuPosition(btn)
                return;
            }
            if ((!btn && !target.closest('#context-menu'))) {
                this.closeMenu()
            }
        })
        this.menu.addEventListener('click', (e) => {
            if (!this.id) return
            const btn = e.target.closest(`[${this.attributes.menuBtn}]`)
            if (!btn) return
            const attr = btn.getAttribute(this.attributes.menuBtn)
            
            switch (attr) {
                case 'share':
                    this.copyLink()
                break;
                case 'edit':
                    window.dispatchEvent(new CustomEvent('initEditForm', {
                        detail: {id: this.id}
                    }))
                    this.closeMenu()
                break;
            }
        });
    }
    MenuPosition(btn) {
        const rect = btn.getBoundingClientRect();
        
        let top = rect.bottom + 5
        let left = rect.left

        if (left + this.menuWidth > document.documentElement.clientWidth) {
            left = rect.right - this.menuWidth;
        }
        if (rect.bottom + this.menuHeight > document.documentElement.clientHeight) {
            top = rect.top - this.menuHeight;
        }

        this.menu.style.top = `${top}px`;
        this.menu.style.left = `${left}px`;
        this.openMenu()
    }

    openMenu() {
        this.menu.classList.add('active')
    }
    closeMenu() {
        this.menu.classList.remove('active')
        this.id = null
    }
    

    copyLink() {
        navigator.clipboard.writeText(BASE_URL + 'listen?track=' + this.id);
    }


    renderMenu() {
        let contentHTML = null
        if (this.content) {
            contentHTML = Templates.contextMenu(this.content)
        } else {
            contentHTML = Templates.contextMenu(this.types.global)
        }
        this.menu.innerHTML = contentHTML
    }
    getMenuSize() {
        const size = this.menu.getBoundingClientRect()
        this.menuWidth = Math.ceil(size.width)
        this.menuHeight = Math.ceil(size.height)
    }
    init(type = 'global') {
        this.content = this.types[type]

        this.menuWidth = null
        this.menuHeight = null

        this.renderMenu()
        this.getMenuSize()
        if (!this.status.isInited) {
            this.initListeners()
            this.status.isInited = true
        }
    }
}