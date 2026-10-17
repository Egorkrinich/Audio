export default class SPA {
    constructor(instances) {
        this.container = document.querySelector('#page-container')

        this.instances = instances

        this.previousPage = null;
        this.nextPage     = null;

        this.initListeners()
    }
    initListeners() {
        document.addEventListener('click', (e) => {
            const linkEl = e.target.closest('a')
            if (!linkEl) return
            const targetAttr = linkEl.getAttribute('target')
            const link = linkEl.href
            if (link.startsWith(BASE_URL) && targetAttr !== '_blank') {
                e.preventDefault()
                if (window.location.href === link) return

                this.previousPage = this.splitLink(window.location.href)
                this.nextPage = this.splitLink(link)

                history.pushState(null, '', link)
                this.getPage(link)
            }
        })
        window.addEventListener('popstate', () => {
            const link = window.location.href

            this.previousPage = this.nextPage
            this.nextPage = this.splitLink(link)
            
            this.getPage(link)
        })
    }
    getPage(link) {
        fetch(link, {
            method: "GET",
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then((res) => res.json())
        .then(async (pageData) => {
            this.destroyPageInstances();

            window.PAGE_DATA = pageData.data
            window.dispatchEvent(new CustomEvent('SPA:change-page', {
                detail: {
                    from: this.previousPage,
                    to: this.nextPage
                }
            }))

            this.container.innerHTML = ''
            this.container.innerHTML = pageData.html

            await this.runPageInstances()
        })
    }

    destroyPageInstances() {
        switch (this.previousPage) {
            case 'home':
                this.instances['TrackFeed'].destroy()
            break;
            case 'publish':
                this.instances['Publish'].destroy()
                break;
            case 'listen':
                this.instances['Player-static'].destroy()
            break;
        }
    }
    async runPageInstances() {
        switch (this.nextPage) {
            case 'home':
                await this.runInstance('TrackFeed')
            break;
            case 'publish':
                await this.runInstance('Publish')
            break;
            case 'listen':
                await this.runInstance('Player', {
                    instName: 'Player-static',
                    params: {
                        type: 'static', 
                        engine: this.instances['AudioEngine']
                    }
                })
            break;
        }
    }

    async runInstance(className, {instName = null, params = {}} = {}) {
        instName = instName || className
        if (this.instances[instName]) {
            
            await this.instances[instName].init(params)
            
        } else {
            const classFile = await import(`./${className}.js`)
            const TargetClass = classFile[className]
            
            this.instances[instName] = new TargetClass()
            await this.instances[instName].init(params)
        }
    }

    splitLink(link) {
        return link.replace(BASE_URL, '').split('?')[0] || 'home'
    }
}