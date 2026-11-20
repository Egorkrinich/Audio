import { Templates } from "../Templates.js";

export class Playlist {
    attributes = {
        id: 'data-pl-id',
        el: 'data-pl-el'
    }
    constructor() {
        this.container = document.getElementById('playlist-view')
        this.details = this.container.querySelector(`[${this.attributes.el}="details"]`)
        this.list = this.container.querySelector(`[${this.attributes.el}="list"]`)

        this.currentIndex = 0
        
        this.playlist = null

        this.restorePlaylist()
        this.initListeners()
    }

    initListeners() {
        this.list.addEventListener('click', (e) => {
            const btn = e.target.closest(`[${this.attributes.id}]`)
            if (!btn) return
            const trackId = btn.getAttribute(this.attributes.id);
            const tracks = this.playlist.tracks

            this.currentIndex = tracks.findIndex(({id}) => id === trackId)

            this.saveIndex()
            
            const trackData = tracks.at(this.currentIndex)

            window.dispatchEvent(new CustomEvent('Playlist', {
                detail: {
                    action: 'set-track',
                    track: trackData
                }
            }))
        })

        window.addEventListener('Track', (e) => {
            const details = e.detail;

            switch(details.action) {
                case 'ended':
                    if (details.type !== 'sticky') return;

                    const hasTrack = this.playlist.tracks
                    .some(({id}) => id = details.stickyTrack)  
                    if (!hasTrack) return

                    this.currentIndex++
                    if (this.currentIndex >= this.playlist.tracks.length) {
                        this.currentIndex = 0
                    }
                    this.saveIndex()
                    
                    const trackData = this.playlist.tracks.at(this.currentIndex)

                    window.dispatchEvent(new CustomEvent('Player', {
                        detail: {
                            'action': 'set-track',
                            'type': 'sticky',
                            'track': trackData
                        }
                    }))
                break;
            }

        })
    }
    async restorePlaylist() {
        const storage = this.getStorage()
        this.currentIndex = storage.trackIndex


        await this.getPlaylist(storage.id);
        this.renderPlaylist()
    }


    saveIndex() {
        const storage = this.getStorage()
        storage.lastIndex = this.currentIndex;
        this.saveStorage(storage)
    }

    getStorage() {
        return JSON.parse(localStorage.getItem('storedPlaylist'))
    }
    saveStorage(storage) {
        localStorage.setItem('storedPlaylist', JSON.stringify(storage))
    }

    async getPlaylist(id) {
        return fetch(`API/Playlist/getPlaylist?id=${id}`)
        .then((res) => res.json())
        .then((playlist) => { this.playlist = playlist })
    }
    renderPlaylist() {
        this.details.innerHTML = Templates.playlistDetails(this.playlist.details)
        this.list.innerHTML    = Templates.playlistList(this.playlist.tracks)
    }

    // -- Public methods --
    getNextTrack() {
        if (details.type !== 'sticky') return;
        this.currentIndex++
        const tracks = this.playlist.tracks

        if (this.currentIndex >= tracks.length) {
            this.currentIndex = 0
        }

        this.saveIndex()
        
        const track = tracks.at(this.currentIndex)
        return (track)
    }
    getPrevTrack() {

    }
}