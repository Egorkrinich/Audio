export default class AudioEngine {
    constructor() {
        this.audio = new Audio();

        this.tracks = {
            'static': window.PAGE_DATA?.track || null,
            'sticky': JSON.parse(localStorage.getItem('resumeTrack')) || null
        }

        this.lastType = null


        this.status = {
            isFirstCheck: true
        }

        this.initListeners()
    }
    initListeners() {
        this.audio.addEventListener('ended', () => {
            window.dispatchEvent(new CustomEvent('Track', {
                detail: {
                    action: 'ended',
                    type: this.lastType,
                    stickyTrack: this.tracks.sticky.id
                }
            }))
        })
        window.addEventListener('SPA:change-page', (e) => {
            const previousPage = e.detail.from
            const nextPage = e.detail.to
            switch (previousPage) {
                case 'listen':
                    const isStaticPlaying = this.lastType === 'static' &&
                    !this.audio.paused
                    if (!this.tracks['static'] || !isStaticPlaying) break;

                    this.tracks['sticky'] = this.tracks['static']
                    localStorage.setItem('resumeTrack', 
                        JSON.stringify(this.tracks['static']
                    ))
                    
                    this.tracks['static'] = null
                    this.lastType = 'sticky'
                    
                    window.dispatchEvent(new Event('AE:sticky-activate'))
                break;
            }
            switch (nextPage) {
                case 'listen':
                    this.tracks['static'] = window.PAGE_DATA?.track
                break;
            }
        })
    }
    play(type) {
        if (type !== this.lastType) {
            this.audio.src = this.tracks[type]['audio']
            this.lastType = type
        }
        this.audio.play()
        setTimeout(() => {

            window.dispatchEvent(new CustomEvent('Track', {
                detail: { action: 'play' }
            }))
        }, 0)
    }
    mute(action) {
        this.audio.muted = action
        window.dispatchEvent(new CustomEvent('Track', {
            detail: { action: 'toggleMute'}
        }))
    }
    pause() {
        this.audio.pause() 
    }

    next() {} 
    previous() {}
    setTrack(type, audio) {
        this.lastType = type
        if (this.tracks[type] !== audio) {
            this.audio.src = audio
        }
        this.audio.currentTime = 0
        if (this.audio.paused) {
            this.play(type)
        }
    }

    // -- Get --

    get getCurrentTime() { 
        return this.audio.currentTime 
    }
    get hasMuted() { 
        return this.audio.muted 
    }
    getTrackDuration(type) {
        return this.tracks[type]?.duration ?? 0
    }

    // -- Set --
    currentTime(time) {
        this.audio.currentTime = time
    }
}