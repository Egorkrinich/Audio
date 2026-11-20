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
    handlers = {
        onCreateSubmit: (e) => {
            e.preventDefault()
            const createData = new FormData(this.createForm)

            this.sendData(createData, this.API.create)
        }
    }

    constructor() {
        this.createForm = null


        this.initListeners()
    }
    initListeners() {
        this.createForm?.addEventListener('submit', this.handlers.onCreateSubmit)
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
    init() {
        this.createForm = document.querySelector('#create-playlist')

        this.initListeners()
    }
    destroy() {
        this.createForm.removeEventListener('submit', this.handlers.onCreateSubmit)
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