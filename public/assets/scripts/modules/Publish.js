import { getElement, emit } from "./helper.js"

export class Publish {
    API = {
        add:    'addTrack',
        edit:   'editTrack',
        delete: 'deleteTrack',
        get:    'getTrack',
        folder: 'uploadFolder'
    }
    attributes = {
        el: 'data-publish-el',
        thumb:  'data-publish="thumb"',
        track:  'data-publish="track"',
        delete: 'data-publish="delete"'
    }
    handlers = {
        onChange: (e) => {
            const inp = e.target
            if (!['thumb', 'track'].includes(inp.name)) return
            const files = inp.files
            if (files.length <= 0) return
            
            const file = files[0]
             
            const { form, data, els } = inp.form === this.edit.form ? 
            this.edit : this.upload
            
            if (data[inp.name]) {
                URL.revokeObjectURL(data[inp.name])
                data[inp.name] = null
            }
            data[inp.name] = URL.createObjectURL(file)
            
            switch (inp.name) {
                case 'thumb':
                    if (!els['thumb']) {
                        els.thumb = form.querySelector(`[${this.attributes.el}="thumb"]`)
                    }
                    if (!els['thumb']) return
                    els.thumb.src = data['thumb']
                break;
                case 'track':
                    if (!els['track']) {
                        els.track = form.querySelector(`[${this.attributes.el}="track"]`)
                    }
                    if (!els['track']) return
                    els.track.src = data['track'];
                    els.track.style.display = 'block';
                break;
            }
            
        },
        onSubmitUpload: async (e) => {
            e.preventDefault()
            const data = new FormData(this.upload.form)

            const duration = await this.getMediaDuration();
            data.append('duration', duration)

            this.sendData(data, this.API.add)
        },
        onSubmitEdit: (e) => {
            e.preventDefault()

            const editData = new FormData();
            const { form } = this.edit;

            ['title', 'artist'].forEach((key) => {
                const value = form.elements[key].value;
                if (value !== form.elements[key].defaultValue) {
                    editData.append(key, value)
                }
            })
            const files = this.edit.form.thumb.files
            if (files.length > 0) editData.append('thumb', files[0])

            const isFormEmpty = editData.keys().next().done
            if (!isFormEmpty) {
                editData.append('id', this.edit.data.id)
                this.sendData(editData, this.API.edit)
            }
        },  
        onDeleteEdit: (e) => {
            const button = e.target.closest('[data-publish="delete"]')
            if (!button) return
            e.preventDefault()
            if (confirm('Are you sure?')) {
                const data = new FormData()
                data.append('id', this.edit.data.id)
                this.sendData(data, this.API.delete)
            }

        },

        onSubmitFolder: (e) => {
            e.preventDefault()
            const {form, data} = this.folder;
            const folder = form.querySelector(`[${this.attributes.el}="folder"]`)

            data.folder = Array.from(folder.files).filter(file => 
                file.type.startsWith('audio/') ||
                /\.(mp3|m4a|wav|wave|flac|ogg|webm)$/i.test(file.name)
            );
            const playlistId = form.playlist.value

            data.playlistId = playlistId


            data.chunkIndex = 0;
            data.chunkSize = 10;
            data.folderLength = data.folder.length;
            this.getFolderChunk()
        }
    }
    constructor() {
        this.upload = {
            form: null,
            data: {},
            els: {}
        }
        this.edit = {
            form: null,
            data: {},
            els: {}
        }
        this.folder = {
            form: null,
            data: {},
            els: {}
        }

        this.status = {
            currentForm: null,
            isInited: false,
        }
    }
    initListeners() {
        // -- Upload form --
        this.upload.form.addEventListener('change', this.handlers.onChange)
        this.upload.form.addEventListener('submit', this.handlers.onSubmitUpload)
        // -- Edit form --
        this.edit.form.addEventListener('change', this.handlers.onChange)
        this.edit.form.addEventListener('submit', this.handlers.onSubmitEdit)
        this.edit.form.addEventListener('click', this.handlers.onDeleteEdit)
        // -- Upload Folder form --
        this.folder.form.addEventListener('submit', this.handlers.onSubmitFolder)

        // -- Global listeners --
        if (this.status.isInited) return

        window.addEventListener('initEditForm', (e) => {
            this.edit.data.id = e.detail.id
            this.initEditForm()
        })
        
        this.status.isInited = true
    }
    
    sendData(data, API) {
        fetch(`API/Tracks/${API}`, {
            method: "POST",
            body: data
        })
        .then((res) => res.json())
        .then((res) => {
             console.log(res)
            switch(API) {
                
                case this.API.folder:
                    const {form, data, els} = this.folder;

                    const uploaded = Math.min((data.chunkIndex * data.chunkSize)
                    + data.chunkSize, data.folderLength);

                    const percent = Math.round((uploaded / data.folderLength) * 100);
                    const progress = getElement(
                        form, 'progress', els, `[${this.attributes.el}="progress"]`
                    )

                    this.updateProgress(progress, percent)
                    // emit('Toast', res);
                   

                    data.chunkIndex++
                    this.getFolderChunk();
                break;
            }
        })
    }

    initEditForm() {
        fetch(`${BASE_URL}API/Tracks/${this.API.get}?id=${this.edit.data.id}`)
        .then((res) => res.json())
        .then((track) => {
            const { form, data, els } = this.edit;

            ['title', 'artist'].forEach(key => {
                form.elements[key].value = track[key]
                form.elements[key].defaultValue = track[key]
            });
            form.elements.thumb.value = ''
            data.isThumbChanged = false

            if (!els.thumb) {
                els.thumb = form.querySelector(`[${this.attributes.el}="thumb"]`)
            }
            if (els.thumb) {
                els.thumb.src = BASE_URL + track.thumb
                els.thumb.alt = 'Current thumb'
            }

            if (data.thumb) {
                URL.revokeObjectURL(data.thumb)
                data.thumb = null
            }
        })
    }

    getMediaDuration(file = null) {
        return new Promise((res) => {
            const audio = new Audio()
            audio.preload = 'metadata';
            audio.src = file ? URL.createObjectURL(file) :
            this.upload.data.track

            audio.onloadedmetadata = () => {
                if (file) URL.revokeObjectURL(audio.src)
                res(Math.floor(audio.duration));
            };
        });
    }

    init() {
        this.edit.form   = document.getElementById(`publish-edit`)
        this.upload.form = document.getElementById(`publish-upload`)
        this.folder.form = document.getElementById(`publish-folder`)
        
        this.initListeners()
    }
    destroy() {
        // -- Upload form --
        this.upload.form?.removeEventListener('change', this.handlers.onChange)
        this.upload.form?.removeEventListener('submit', this.handlers.onSubmitUpload)
        // -- Edit form --
        this.edit.form?.removeEventListener('change', this.handlers.onChange);
        this.edit.form?.removeEventListener('submit', this.handlers.onSubmitEdit)
        this.edit.form?.removeEventListener('click', this.handlers.onDeleteEdit)

        Object.keys(this).forEach(key => {
            const excludes = ['handlers', 'attributes', 'API', 'status']
            if (excludes.includes(key)) return;

            this[key] = (() => {
                switch (key) {
                    case 'upload':
                    case 'edit': 
                    case 'folder':
                    return { 'form': null, 'data': {}, 'els': {} }
                    default:
                    return null
                }
            })()
        });
    }
    updateProgress(element, percent) {
        if (!element) return;
        const clamped = Math.max(0, Math.min(100, percent)); 
        element.style.transform = `scaleX(${clamped}%)`;
    }
    async getFolderChunk() {
        const data = this.folder.data;

        const chunkSize = data.chunkSize;
        const start = data.chunkIndex * chunkSize;

        if (start >= data.folderLength) {
            return;
        }

        const chunk = data.folder.slice(start, start + chunkSize);
        const formData = new FormData();
        
        for (const track of chunk) {
            const duration = await this.getMediaDuration(track);
            formData.append('folder[]', track);
            formData.append('playlist', data.playlistId);
            formData.append('durations[]', duration);
        }

        this.sendData(formData, this.API.folder)
    }
}