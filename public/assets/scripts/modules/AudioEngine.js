export default class AudioEngine {
    constructor(playlist) {
        this.audio = new Audio();
        this.Playlist = playlist


        this.tracks = {
            'static': window.PAGE_DATA?.track || null,
            'sticky': this.getStorage() || null
        }

        this.lastPlayerType = null
        this.initListeners()
    }
    initListeners() {
        this.audio.addEventListener('ended', () => {
            window.dispatchEvent(new CustomEvent('AE', {
                detail: { action: 'track-ended' }
            }))
            setTimeout(() => { this.next() }, 2000)
        })
        window.addEventListener('SPA:change-page', (e) => {
            const prevPage = e.detail.from
            const nextPage = e.detail.to

            switch (prevPage) {
                case 'listen':
                    const isStaticPlaying = this.lastPlayerType === 'static'
                    && !this.audio.paused


                    if (!this.tracks['static'] || !isStaticPlaying) break;

                    this.tracks['sticky'] = this.tracks['static']
                    this.tracks['static'] = null

                    this.saveStorage(this.tracks['sticky'])
                    this.lastPlayerType = 'sticky'
                    
                    window.dispatchEvent(new CustomEvent('AE', {
                        detail: { 
                            action: 'sticky-activate',
                            include: ['sticky'] 
                        }
                    }))
                break;
            }
            switch (nextPage) {
                case 'listen':
                    this.tracks['static'] = window.PAGE_DATA?.track
                break;
            }
        })
        window.addEventListener('Playlist', (e) => {
            const details = e.detail;

                switch(details.action) {
                case 'set-track':
                    this.setTrack('sticky', details.track.audio)
                    this.tracks['sticky'] = details.track;
                    this.saveStorage(details.track)

                    const { audio, ...trackMeta} = details.track;

                    window.dispatchEvent(new CustomEvent('AE', {
                        detail: {
                            action: 'play-start',
                            meta: trackMeta,
                            include: ['sticky']
                        }
                    }))
                break;
            }
        })
    }
    play(type) {
        if (type !== this.lastPlayerType) {
            this.audio.src = this.tracks[type]['audio']
            this.lastPlayerType = type
        }

        this.audio.play()
        window.dispatchEvent(new CustomEvent('AE', {
            detail: { 
                action: 'track-started',
                exclude: [type]
            }
        }))
    }
    mute(action) {
        this.audio.muted = action

        window.dispatchEvent(new CustomEvent('AE', {
            detail: { action: 'mute-toggled' }
        }))
    }
    pause() {
        this.audio.pause() 
    }
    next() {
        const track = this.Playlist.getNextTrack()
        this.setTrack('sticky', track.audio)

        window.dispatchEvent(new CustomEvent('AE', {
            detail: {
                action: 'track-changed',
                track: {
                    thumb:  track.thumb,
                    title:  track.title,
                    artist: track.artist
                }
            }
        }))
    }
    prev() {

    }
    setTrack(type, audio) {
        this.lastPlayerType = type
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

    saveStorage(track) {
        localStorage.setItem('storedTrack', JSON.stringify(track))
    }
    getStorage() {
        return JSON.parse(localStorage.getItem('storedTrack'))
    }
}