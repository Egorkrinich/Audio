import { Templates } from "../Templates.js"

export class PlaylistPublish {
    API = {
        create: 'createPlaylist',
        edit:   'editPlaylist',
        delete: 'deletePlaylist',
        get:    'getPlaylist'
    }
    attributes = {
        el: 'data-pl-publish',
        id: 'data-pl-publish-id',
        btn: 'data-pl-publish-btn',
    }
    handlers = {
        onSubmitCreate: (e) => {
            e.preventDefault()
            const createData = new FormData(this.create.form)

            this.sendData(createData, this.API.create)
        },
        onClickEdit: (e) => {
            const btn = e.target.closest(`[${this.attributes.btn}=deletePlaylist]`)
            if (!btn) return
            if (confirm('Are you sure?')) {
                const id = this.edit.data['playlistId']
                fetch(`API/Playlist/${this.API.delete}?playlistId=${id}`)
                .then((res) => res.json())
                .then((res) => {
                    window.dispatchEvent(new CustomEvent('toast', {
                        detail: {
                            success: res.success,
                            message: res.message
                        }
                    }))
                    if (res.success) setTimeout(() => location.reload(), 2000)
                })
            }       
        },
        onSubmitEdit: (e) => {
            e.preventDefault()
            const {form, data} = this.edit;
            const formData = new FormData();

            const fields = form.querySelectorAll('input, select')
            fields.forEach((field) => {
                if (field.tagName === 'SELECT') {
                    const isChanged = Array.from(field.options)
                    .find((opt) => opt.defaultSelected).value !== field.value

                    if (isChanged) formData.append(field.name, field.value)
                    return;
                }
                
                const isChanged = field.value !== field.defaultValue;

                if (isChanged && field.value !== "") {
                    formData.append(field.name, field.value)
                }
            })

            if (data['isTracksChanged']) {
                const { moved, deleted } = data['tracks'].reduce((acc, {id, position, deleted}) => {
                    if (deleted) {
                        acc.deleted.push(id)
                    } else {
                        if (position !== acc.pos) {
                            acc.moved.push({ id, position: acc.pos })
                        }
                        acc.pos++
                    }

                    return acc;
                }, {moved: [], deleted: [], pos: 1})
                if (deleted.length > 0) formData.append('deleted', JSON.stringify(deleted))
                if (moved.length > 0) formData.append('moved', JSON.stringify(moved))
            }





            const isEmpty = formData.keys().next().done
            if (!isEmpty) {
                formData.append('playlistId', data['playlistId'])
                this.sendData(formData, this.API.edit)
            }
        },
        onClickEditList: (e) => {
            e.preventDefault()
            e.stopPropagation()

            const btn = e.target.closest(`[${this.attributes.btn}]`)
            if (!btn) return

            const data = this.edit.data;

            const action = btn.getAttribute(this.attributes.btn)
            const trackEl = btn.closest(`[${this.attributes.id}]`)

            const id = trackEl.getAttribute(this.attributes.id) 
            const index = data.tracks.findIndex((track) => track.id === id)

            switch (action) {
                case 'moveUp': 
                    this.movePosition(index, trackEl, 'up'); 
                break;
                case 'moveDown': 
                    this.movePosition(index, trackEl, 'down');
                break;
                case 'delete':
                    data['isTracksChanged'] = true;
                    trackEl.classList.toggle('deleted')
                    data.tracks[index].deleted = !data.tracks[index].deleted;
                break;
            }
        }
    }

    constructor() {
        this.create = {
            form: null,
            data: {},
            els: {}
        }
        this.edit = {
            form: null,
            data: {},
            els: {}
        }

        this.state = {
            isInited: false,
            isDestroyed: false,
        }


        this.initListeners()
    }
    initListeners() {
        // -- Create form --
        this.create.form?.addEventListener('submit', this.handlers.onSubmitCreate)
        
        
        // -- Edit form --
        this.edit.form?.addEventListener('submit', this.handlers.onSubmitEdit)
        this.edit.form?.addEventListener('click', this.handlers.onClickEdit)
        this.edit.els['list']?.addEventListener('click', this.handlers.onClickEditList)

        const state = this.state;
        if (state.isInited) return;

        window.addEventListener('initEditForm', (e) => {
            if (state.isDestroyed) return;

            const data = this.edit.data;
            if (data['playlistId'] === e.detail.id) return;

            data['playlistId'] = e.detail.id;

            this.initEditForm()
        })

        state.isInited = true
    }
    async initEditForm() {
        const { form, data } = this.edit;
        const { details, tracks } = await this.getPlaylist(data['playlistId'])
        
        form.elements.title.value = details.title;
        form.elements.type.value = details.type;

        form.elements.title.defaultValue = details.title;
        Array.from(form.elements.type).forEach((opt) => {
            opt.defaultSelected = (opt.value === details.type);
        })
        if (tracks) {
            data['tracks'] = tracks.map((t) => ({...t, deleted: false}))
            this.renderEditVideos()
        }
    }
    


    getPlaylists() {
        return fetch(`${BASE_URL}API/Playlist/getPlaylists`)
        .then((res) => res.json())
    }
    getPlaylist(id) {
        return fetch(`${BASE_URL}API/Playlist/${this.API.get}?id=${id}`)
        .then((res) => res.json())
    }
    init() {
        this.container = document.getElementById('playlists-container')
        this.create.form = document.getElementById('playlist-create')

        const e = this.edit;
        e.form = document.getElementById('playlist-edit')
        e.els['list'] = e.form.querySelector(`[${this.attributes.el}="list"]`)

        this.state.isDestroyed = false;

        this.renderPlaylists()
        this.initListeners()
    }
    destroy() {
        // -- Create form --
        this.create.form?.removeEventListener('submit', this.handlers.onSubmitCreate)
        
        
        // -- Edit form --
        this.edit.form?.removeEventListener('submit', this.handlers.onSubmitEdit)
        this.edit.form?.removeEventListener('click', this.handlers.onClickEdit)
        this.edit.els['list']?.removeEventListener('click', this.handlers.onClickEditList)
        this.state.isDestroyed = true;
        
        Object.keys(this).forEach(key => {
            const excludes = ['API', 'attributes', 'handlers', 'state']
            if (excludes.includes(key)) return;

            if (['create', 'editt'].includes(key)) {
                const obj = this[key];
                Object.values(obj.data).forEach((v) => {
                    if (typeof v === 'string' && v.startsWith('blob:')) {
                        URL.revokeObjectURL(v);
                    }
                })
                this[key] = {form: null, data: {}, els: {}}
                return;
            }

            this[key] = null;
        });
    }



    sendData(data, API) {
        fetch(`${BASE_URL}API/Playlist/${API}`, {
            method: 'POST',
            body: data
        })
        .then((res) => res.json())
        .then((res) => {
            console.log(res);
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
    renderEditVideos() {
        const { data, els } = this.edit;
        els['list'].innerHTML = "";
        data['tracks'].forEach((track) => {
            const trackHTML = Templates.playlistEditTrack(track)
            els['list'].insertAdjacentHTML('beforeend', trackHTML)
        })
    }



    movePosition(index, trackEl, direction) {
        if (index <= -1) return;
        const { tracks } = this.edit.data;
        this.edit.data['isTracksChanged'] = true;

        
        if (direction === 'up' && index > 0) {
            [tracks[index], tracks[index - 1]] = [tracks[index - 1], tracks[index]];

            trackEl.previousElementSibling.before(trackEl);
        }

        if (direction === 'down' && index < tracks.length - 1) {
            [tracks[index], tracks[index + 1]] = [tracks[index + 1], tracks[index]];

            trackEl.nextElementSibling.after(trackEl);
        }
    }
    renderPlaylists() {
        fetch('API/Playlist/getUserPlaylists')
        .then((res) => res.json())
        .then((playlists) => {
            const playlistsHTML = playlists
            .map((p) => Templates.playlistCard(p)).join('')

            this.container?.insertAdjacentHTML('beforeend', playlistsHTML)
        })
    }
}