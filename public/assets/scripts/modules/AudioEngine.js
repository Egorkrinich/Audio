export default class AudioEngine {
    constructor(playlist) {
        this.audio = new Audio();
        this.Playlist = playlist


        this.tracks = {
            'static': window.PAGE_DATA?.track || null,
            'sticky': this.getStorage() || null
        }

        this.state = {
            lastPlayerType: null
        }
        

        this.setStoredTrack()
        this.initListeners()
    }
    initListeners() {
        this.audio.addEventListener('ended', () => {
            this.emit({
                action: 'set-pause',
                include: [this.state.lastPlayerType]
            })
            
            if (this.state.lastPlayerType !== 'sticky') return
            setTimeout(() => { this.next() }, 1000)
        })
        window.addEventListener('SPA:change-page', (e) => {
            const prevPage = e.detail.from
            const nextPage = e.detail.to

            switch (prevPage) {
                case 'listen':
                    const lastPlayerType = this.state.lastPlayerType;
                    const isStaticPlaying = lastPlayerType === 'static' 
                    && !this.audio.paused


                    if (!this.tracks['static'] || !isStaticPlaying) {
                        if (lastPlayerType === 'static') {
                            this.audio.pause()
                            this.audio.removeAttribute('src')
                            this.audio.load()
                            this.state.lastPlayerType = null;
                        }
                        break;
                    }

                    this.tracks['sticky'] = this.tracks['static']
                    this.tracks['static'] = null

                    this.saveStorage(this.tracks['sticky'])
                    this.state.lastPlayerType = 'sticky'

                    const trackDetails = this.pick(this.tracks.sticky)

                    this.emit({
                        action: 'set-track',
                        include: ['sticky'],
                        track: trackDetails
                    })
                    this.emit({ 
                        action: 'set-play',
                        include: ['sticky'] 
                    })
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
                    const track = details.track;
                    this.setTrack('sticky', track.audio)
                    this.tracks['sticky'] = track;
                    this.saveStorage(track)

                    
                    const trackDetails = this.pick(track)

                    this.emit({
                        action: 'set-track',
                        include: ['sticky'],
                        track: trackDetails,
                    })
                    this.emit({
                        action: 'set-play',
                        include: ['sticky']
                    })
                break;
            }
        })
    }
    play(type) {
        if (type !== this.state.lastPlayerType) {
            const isAudioMatch = this.audio.currentSrc.endsWith(this.tracks[type].audio)
            if (isAudioMatch && this.audio.hasAttribute('src')) {
                this.currentTime(0)
            } else {
                this.audio.src = this.tracks[type]['audio']
            }
            this.state.lastPlayerType = type
        }

        this.audio.play()
        this.emit({ 
            action: 'set-pause',
            exclude: [type]
        })
    }
    pause() {
        this.audio.pause() 
    }
    mute(action) {
        this.audio.muted = action

        this.emit({action: 'toggle-mute'})
    }
    next() {
        const includes = this.Playlist.includes(this.tracks['sticky'].id)
        if (!includes) return;

        const track = this.Playlist.getNextTrack()

        this.tracks['sticky'] = track;
        this.setTrack('sticky', track.audio)
        this.saveStorage(track)
        
        const trackDetails = this.pick(track)

        this.emit({
            action: 'set-track',
            include: [this.state.lastPlayerType],
            track: trackDetails
        })
        this.emit({
            action: 'set-play',
            include: [this.state.lastPlayerType]
        })
    }


    setTrack(type, audio) {
        this.state.lastPlayerType = type
        this.audio.src = audio
        
        this.audio.currentTime = 0
        if (this.audio.paused) {
            this.play(type)
        }
    }
    currentTime(time) {
        this.audio.currentTime = time
    }
    async setStoredTrack() {
        let track = this.getStorage();

        if (!track) {
            track = await this.Playlist.getCurrentTrack()
        }
        if (!track) return

        const trackDetails = this.pick(track)

        setTimeout(() => {
            this.emit({
                action: 'set-track',
                include: ['sticky'],
                track: trackDetails
            })
        }, 0)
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

    // -- Helper methods --
    emit(details) {
        window.dispatchEvent(new CustomEvent('AE', {
            detail: details
        }))
    }
    pick(obj, keys = ['thumb', 'title', 'artist']) {
        const result = {};
        if (!obj) return {};

        for (const key of keys) {
            if (key in obj) result[key] = obj[key]; 
        }

        return result;
    }

        // Storage
    saveStorage(track) {
        localStorage.setItem('storedTrack', JSON.stringify(track))
    }
    getStorage() {
        return JSON.parse(localStorage.getItem('storedTrack'))
    }
}