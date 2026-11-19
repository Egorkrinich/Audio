import { Templates } from "../Templates.js"

export class PlaylistPublish {
    API = {
        create: 'createPlaylist',
        edit:   'editPlaylist',
        delete: 'deletePlaylist',
        get:    'getPlaylist'
    }
    editAttr = {
        btn:  'data-pp-edit-btn',
        id:   'data-pp-edit-id',
        list: 'data-pp-edit="list"'
    }

    constructor() {
        this.createForm = document.querySelector('#create-playlist')


        this.initListeners()
    }
    initListeners() {
        // Create new playlist listener
        this.createForm?.addEventListener('submit', (e) => {
            e.preventDefault()
            const createData = new FormData(this.createForm)

            this.sendData(createData, this.API.create)
        })
    }




    // -- GET and POST --
    getPlaylists() {
        return fetch(`${BASE_URL}API/Playlist/getPlaylists`)
        .then((res) => res.json())
    }
    getPlaylist() {
        return fetch(`${BASE_URL}API/Playlist/${this.API.get}?id=${this.playlistId}`)
        .then((res) => res.json())
    }


    sendData(data, API) {
        fetch(`${BASE_URL}API/Playlist/${API}`, {
            method: 'POST',
            body: data
        })
        .then((res) => res.json())
        .then((res) => {
            switch (API) {
                default:
                    window.dispatchEvent(new CustomEvent('toast', {
                        detail: res
                    }))
                    if (res.success) {
                        setTimeout(() => { location.reload() }, 3000)
                    }
                break;
            }
        })
    }
}