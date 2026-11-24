export class Publish {
    API = {
        add:    'addTrack',
        edit:   'editTrack',
        delete: 'deleteTrack',
        get:    'getTrack',
        folder: 'addFolder'
    }
    attributes = {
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
                        els.thumb = form.querySelector(`[${this.attributes.thumb}]`)
                    }
                    if (!els['thumb']) return
                    els.thumb.src = data['thumb']
                break;
                case 'track':
                    if (!els['track']) {
                        els.track = form.querySelector(`[${this.attributes.track}]`)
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
            const formData = new FormData()
            const folder = this.folder.form['folder[]']

            const audioFiles = Array.from(folder.files).filter(file => 
                file.type.startsWith('audio/') ||
                /\.(mp3|m4a|wav|wave|flac|ogg|webm)$/i.test(file.name)
            );
            audioFiles.forEach((file) => {
                formData.append('trackFolder[]', file)
            }) 
            formData.append('playlist', this.folder.form['playlist'].value)

            this.sendData(formData, this.API.folder)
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
            // window.dispatchEvent(new CustomEvent('toast', {
            //     detail: res
            // }))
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
                els.thumb = form.querySelector(`[${this.attributes.thumb}]`)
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
}