// import { formatTime, ops } from "./helper.js"

export class Player {
    actionBtns = {}
    attr = { 
        action: 'data-player-action'
    }
    actions = {
        play:    'toggle-play',
        sound:   'toggle-sound',
        advance: 'toggle-advance',
        pip:     'toggle-pip'
    }
    handlers = {
        onPointerDownPB: (e) => {
            if (!this.PBRect) {
                this.PBRect = this.PB.getBoundingClientRect();
            }
            this.togglePlay(false)
            this.scrub(e.offsetX)

            
            window.addEventListener('pointermove', this.handlers.onPointerMovePB)

            window.addEventListener('pointerup', 
            this.handlers.onPointerUpPB, {once: true})
        },
        onPointerMovePB: (e) => {
            if (!this.isPaused) this.togglePlay(false) 
            this.scrub(e.offsetX)
        },
        onPointerUpPB: (e) => {
            window.removeEventListener('pointermove', 
            this.handlers.onPointerMovePB)

            const exactX = e.clientX - this.PBRect.left;
            this.scrub(exactX, 0)
        },

        onPointerDownPlayer: (e) => {
            if (e.button !== 0) return;

            const btn = e.target.closest(`[${this.attr.action}]`)
            if (!btn) return

            const btnAttr = btn.getAttribute(this.attr.action)

            switch (btnAttr) {
                case this.actions.play: 
                    this.togglePlay()
                break;
                case this.actions.sound:
                    this.toggleSound()
                break;
                case this.actions.advance:
                    this.toggleAdvance()
                break;
                case this.actions.pip:
                    this.togglePip()
                break;
            }
        }
    }

    constructor() {
        // -- Audio Engine --
        this.ENGINE = null
        // -- Elements --
        this.player = null
        this.timer  = null

            // Progress Bar
        this.PB     = null
        this.PBLine = null


        // -- State & Flags --

        this.playerType = null

        this.isPaused = true
        
        this.duration = 0

        this.playerStates = {
            isListenersInited: false,
            isPlayerDestroyed: false
        }
        
        
            // Progress bar states
        this.PBTimeout = null
        this.PBRect    = null



        // -- Details --
        this.pipEnabled = null
    }

    initPlayerTypeListeners() {
        if (this.playerType === 'sticky') {
            window.addEventListener('AE:sticky-activate', () => {
                this.actionBtns.play.classList.add('active')
                this.ENGINE.getTrackDuration(this.playerType)
                this.isPaused = false
                this.startProgress()
            })
        } else {

        }
    }
    initListeners() {
        this.player.addEventListener('pointerdown', (e) =>{
            this.handlers.onPointerDownPlayer(e)
        })

        if (!this.playerStates['isListenersInited']) {
            window.addEventListener('Track', (e) => {
                if (this.playerStates['isPlayerDestroyed']) return
                const action = e.detail.action
                
                switch(action) {
                    case 'ended':
                        this.togglePlay(false, true)
                        this.PBLine.style.width = 0
                    break;
                    case 'play':
                        this.togglePlay(true, true)
                        this.PBLine.style.width = 0
                    break;
                    case 'toggleMute':
                        this.actionBtns.sound.classList.toggle('active')
                    break;
                }
            })
            window.addEventListener('Player', (e) => {
                const details = e.detail
                switch(details.action) {
                    case 'set-track':
                        this.ENGINE.setTrack(this.playerType, details.track.audio)
                    break;
                }
            })
            this.playerStates['isListenersInited'] = true
        }
        
        this.PB.addEventListener('pointerdown', this.handlers.onPointerDownPB)
    }
    initDesktopListeners() {
        window.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'INPUT') return;

            switch(e.code) {
                case 'Space':
                    e.preventDefault()
                    this.togglePlay()
                break;
                case 'KeyM':
                    this.toggleSound()
                break;
            }
        })
    }

    togglePlay(forcePlay = null, isVisualOnly = false) {
        if (forcePlay !== null) {
            if (!isVisualOnly) {
                forcePlay ? this.ENGINE.play(this.playerType) : this.ENGINE.pause()
            }
            setTimeout(() => {
                this.isPaused = !forcePlay
                this.actionBtns.play.classList.toggle('active', forcePlay)
                if (forcePlay) this.startProgress()
            }, 0)

            return
        }
        if (this.isPaused) {
            this.ENGINE.play(this.playerType)
            setTimeout(() => {
                this.isPaused = false
                this.actionBtns.play.classList.add('active')
                
                this.startProgress()
            }, 0)
        } else {
            this.ENGINE.pause()
            setTimeout(() => {
                this.isPaused = true
                this.actionBtns.play.classList.remove('active')
            }, 0)
        }
    }
    toggleSound() {
        if (this.ENGINE.hasMuted) {
            this.ENGINE.mute(false)
            this.actionBtns.sound.classList.remove('active')
        } else {
            this.ENGINE.mute(true)
            this.actionBtns.sound.classList.add('active')
        }
    }
    toggleAdvance() {
        this.actionBtns.advance.classList.toggle('active', this.settings['advance'])
    }
    togglePip() {
        if (document.pictureInPictureEnabled) {
            if (document.pictureInPictureElement) {
                document.exitPictureInPicture();
                this.actionBtns.pip.classList.remove('active')
            } else {
                this.video.requestPictureInPicture()
                .catch((e) => console.error("PiP error:", e));
                this.actionBtns.pip.classList.add('active')
            }
        }
    }

    scrub(offsetX, time = 1500) {
        clearTimeout(this.PBTimeout)

        let progressRatio = offsetX / this.PBRect.width
        progressRatio = Math.max(0, Math.min(1, progressRatio))

        const scrubProgress = progressRatio * 100
        this.PBLine.style.width = `${scrubProgress}%`

        this.PBTimeout = setTimeout(() => {
            const scrubTime = progressRatio * this.duration;
            this.togglePlay(true)
            this.ENGINE.currentTime(scrubTime)
        }, time)
    }

    startProgress() {
        const loop = () => {
            if (!this.isPaused) {
                if (this.duration > 0) {
                    const current = this.ENGINE.getCurrentTime
                    this.watchingPercent = (current / this.duration) * 100;
                    this.PBLine.style.width = `${this.watchingPercent}%`;
                }
                requestAnimationFrame(loop);
            }
        };
        requestAnimationFrame(loop);
    }
    setButtons() {
        const buttons = ['play', 'sound', 'pip']
        buttons.forEach((btn) => {
            const el = this.player
            .querySelector(`[${this.attr.action}="${this.actions[btn]}"]`)
            this.actionBtns[btn] = el
        })
    }

    init({type, engine} = {}) {
        this.ENGINE = engine
        
        this.player = document.getElementById(`player--${type}`)
        this.timer  = this.player.querySelector('.control__timer')
        
        this.PB     = this.player.querySelector('.player__progress-bar')
        this.PBLine = this.player.querySelector('.player__progress-line')

        this.playerType = type

        this.duration = this.ENGINE.getTrackDuration(this.playerType)

        this.pipEnabled = document.pictureInPictureEnabled

        this.playerStates['isPlayerDestroyed'] = false

        this.setButtons()
        this.initPlayerTypeListeners()
        this.initListeners()

        if (!USER_CONFIG.isMobile) this.initDesktopListeners()
    }
    destroy() {
        this.player.removeEventListener('pointerdown', this.handlers.onPointerDownPlayer)

        this.PB.removeEventListener('pointerdown', this.handlers.onPointerDownPB)

        this.playerStates['isPlayerDestroyed'] = true
        
        Object.keys(this).forEach(key => {
            const excludes = ['handlers', 'attr', 'actions', 'playerStates']
            if (excludes.includes(key)) return;

            this[key] = (() => {
                switch (key) {
                    case 'duration':
                    return 0   
                    case 'actionBtns':
                    return {}
                    case 'isPaused':
                    return true
                    default:
                    return null
                }
            })()
        });
    }
}