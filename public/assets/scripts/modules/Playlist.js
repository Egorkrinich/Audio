import { Templates } from "../Templates.js";

export class Playlist {
    attributes = {
        playlist: 'data-pl-playlist',
        id: 'data-pl-id',
        el: 'data-pl-el'
    }
    constructor() {
        this.container = document.getElementById('playlist-view')
        this.details = this.container.querySelector(`[${this.attributes.el}="details"]`)
        this.list = this.container.querySelector(`[${this.attributes.el}="list"]`)

        this.currentIndex = 0
        
        this.playlist = null

        this.isPlaylistLoaded = false;

        this.state = {
            hasPlaylist: false
        }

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
    }
    async restorePlaylist() {
        const storage = this.getStorage()
        if (!storage) return; 

        this.state.hasPlaylist = true;
        this.container.classList.add('has-playlist')
        this.currentIndex = storage.lastIndex || 0;


        this.isPlaylistLoaded = this.getPlaylist(storage.id);
        await this.isPlaylistLoaded;
        this.renderPlaylist()
    }


    saveIndex() {
        const storage = this.getStorage()
        if (!storage) return;

        storage.lastIndex = this.currentIndex;
        this.saveStorage(storage)
    }

    getStorage() {
        try {
            return JSON.parse(localStorage.getItem('storedPlaylist'))
        } catch {
            return null;
        }
    }
    saveStorage(storage) {
        localStorage.setItem('storedPlaylist', JSON.stringify(storage))
    }

    renderPlaylist() {
        this.details.innerHTML = Templates.playlistDetails(this.playlist.details)
        this.list.innerHTML = Templates.playlistList(this.playlist.tracks)
    }

    // -- Get queries --
    async getPlaylist(id) {
        return fetch(`API/Playlist/getPlaylist?id=${id}`)
        .then((res) => res.json())
        .then((playlist) => { this.playlist = playlist })
    }

    // -- Public methods --
    getNextTrack() {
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
    async getCurrentTrack() {
        if (this.state.hasPlaylist) return
        const { lastIndex } = this.getStorage()
        await this.isPlaylistLoaded;
        const track = this.playlist.tracks.at(lastIndex)
        return track;
    }
    includes(trackId) {
        const includes = this.playlist.tracks.some(({id}) => id === trackId)  
        return includes;
    }
}