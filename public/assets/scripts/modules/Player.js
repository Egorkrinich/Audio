export class Player {
    attributes = { 
        player:  'data-player',
        action:  'data-player-action',
        element: 'data-player-el'
    }
    controls = {
        play: null,
        mute: null,
    }
    actions = {
        play: 'toggle-play',
        mute: 'toggle-mute'
    }

    handlers = {
        onPointerDownPB: (e) => {
            if (!this.PBRect) {
                this.PBRect = this.PB.getBoundingClientRect();
            }
            this.togglePlay(false)
            this.scrub(e.clientX)

            window.addEventListener('pointermove', this.handlers.onPointerMovePB)

            window.addEventListener('pointerup', 
            this.handlers.onPointerUpPB, {once: true})
        },
        onPointerMovePB: (e) => {
            if (!this.state['isPaused']) this.togglePlay(false) 
            this.scrub(e.clientX)
        },
        onPointerUpPB: (e) => {
            window.removeEventListener('pointermove', this.handlers.onPointerMovePB)
            this.scrub(e.clientX, 0)
        },

        onPointerDownPlayer: (e) => {
            if (e.button !== 0) return;
            const btn = e.target.closest(`[${this.attributes.action}]`)
            if (!btn) return


            const btnAttr = btn.getAttribute(this.attributes.action)

            switch (btnAttr) {
                case this.actions.play: 
                    this.togglePlay()
                break;
                case this.actions.mute:
                    this.toggleMute()
                break;
            }
        }
    }

    constructor() {
        // -- Audio Engine --
        this.engine = null

        // -- Elements --
        this.player = null
        this.timer  = null

        this.detailsEls = {};

            // Progress Bar
        this.PB     = null
        this.PBLine = null

        // -- State & Flags --

        this.type = null

        this.state = {
            isPaused: true,
            isListenersInited: false,
            isPlayerDestroyed: false,
            duration: 0
        }
        
        this.PBTimeout = null
        this.PBRect    = null
    }
    initListeners() {
        this.player.addEventListener('pointerdown', this.handlers.onPointerDownPlayer)
        this.PB.addEventListener('pointerdown', this.handlers.onPointerDownPB)

        if (!this.state['isListenersInited']) {
            window.addEventListener('AE', (e) => {
                if (this.state['isPlayerDestroyed']) return
                
                const details = e.detail;
                if (!details) return;
                const {action, include, exclude} = details;
                
                if (exclude && exclude.includes(this.type)) return
                if (include && !include.includes(this.type)) return
                
                switch(action) {
                    case 'set-play':
                        this.togglePlay(true, true)
                        this.updateDuration()
                        this.setProgress(0)
                    break;
                    case 'set-pause':
                        this.togglePlay(false, true)
                        this.setProgress(0)
                    break;
                    case 'toggle-mute':
                        this.getButton('mute')
                        this.controls.mute.classList.toggle('active')
                    break;
                    case 'set-track':
                        this.updateDuration()
                        this.updateDetails(details.track)
                    break;
                }
            })
            window.addEventListener('Player', (e) => {
                const details = e.detail
                switch(details.action) {
                    case 'set-track':
                        this.engine.setTrack(this.playerType, details.track.audio)
                    break;
                }
            })
            this.state['isListenersInited'] = true
        }
    }


    togglePlay(forcePlay = null, isVisualOnly = false) {
        if (this.state['duration'] === 0) {
            this.updateDuration()
        }
        this.getButton('play')
        
        if (forcePlay !== null) {
            if (!isVisualOnly) {
                forcePlay ? this.engine.play(this.type) :
                this.engine.pause()
            }

            this.state['isPaused'] = !forcePlay;
            this.controls.play.classList.toggle('active', forcePlay)
            if (forcePlay) this.startProgress()

            return;
        }

        if (this.state['isPaused']) {
            this.engine.play(this.type)

            this.state['isPaused'] = false
            this.controls.play.classList.add('active')
            
            this.startProgress()
        } else {
            this.engine.pause()

            this.state['isPaused'] = true
            this.controls.play.classList.remove('active')
        }
    }
    toggleMute() {
        this.getButton('mute')

        if (this.engine.hasMuted) {
            this.engine.mute(false)
            this.controls.mute.classList.remove('active')
        } else {
            this.engine.mute(true)
            this.controls.mute.classList.add('active')
        }
    }


    init({type, engine} = {}) {
        // -- Audio Engine --
        this.engine = engine || null


        // -- Elements --
        this.player = document.querySelector(`[${this.attributes.player}="${type}"]`)
        this.timer  = this.player.querySelector('.control__timer')

            // Progress bar
        this.PB     = this.player.querySelector('.player__progress-bar')
        this.PBLine = this.player.querySelector('.player__progress-line')

        this.type = type

        this.state['isPlayerDestroyed'] = false

        this.initListeners()
    }
    destroy() {
        this.player.removeEventListener('pointerdown', this.handlers.onPointerDownPlayer)

        this.PB.removeEventListener('pointerdown', this.handlers.onPointerDownPB)

        this.state = {
            isPaused: true,
            isListenersInited: false,
            isPlayerDestroyed: true,
            duration: 0
        }
        
        Object.keys(this).forEach(key => {
            const excludes = ['audio', 'handlers', 'attributes', 'actions', 'state']
            if (excludes.includes(key)) return;

            this[key] = (() => {
                switch (key) { 
                    case 'controls':
                    return {}
                    default:
                    return null
                }
            })()
        });

    }

    

    startProgress() {
        const startTrackTime = this.engine.getCurrentTime;
        const startTime = performance.now()

        const loop = (now) => {
            if (this.state['isPaused'] || this.state['duration'] <= 0) return
            
            const elapsedSeconds = (now - startTime) / 1000;
            const currentTime = startTrackTime + elapsedSeconds;

            const progress = Math.min((currentTime / this.state['duration']), 1)
            this.setProgress(progress)
                
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    // -- Helper methods --

    scrub(clientX, time = 1500) {
        clearTimeout(this.PBTimeout)

        const exactX = clientX - this.PBRect.left;
        let progress = exactX / this.PBRect.width
        progress = Math.min(Math.max(progress, 0), 1)
        this.setProgress(progress);

        this.PBTimeout = setTimeout(() => {
            const scrubTime = progress * this.state['duration'];
            this.engine.currentTime(scrubTime)
            this.togglePlay(true)
        }, time)
    }
    getButton(action) {
        if (!this.controls[action]) {
            this.controls[action] = this.player
            .querySelector(`[${this.attributes['action']}="${this.actions[action]}"]`)
        }
    }
    setProgress(progress) {
        const safeProgress = Math.min(Math.max(progress, 0), 1)
        this.PBLine.style.transform = `scaleX(${safeProgress})`
    }
    updateDuration() {
        this.state['duration'] = this.engine.getTrackDuration(this.type)
    }
    updateDetails(details) {
        Object.entries(details).forEach(([key, value]) => {
            if (!this.detailsEls[key]) {
                this.detailsEls[key] = this.player
                .querySelector(`[${this.attributes.element}="${key}"]`)
            }
            switch(key) {
                case 'thumb':
                    this.detailsEls[key].src = value;
                    this.detailsEls[key].alt = `thumb of ${details['title']}`;
                    this.detailsEls[key].classList.add('active')
                break;
                default:
                    this.detailsEls[key].textContent = value;
                break;
            }
        })
    }
    setEngine(engine) {
        this.engine = engine
    }
}