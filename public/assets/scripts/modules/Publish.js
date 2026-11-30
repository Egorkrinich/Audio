import { getElement, emit } from "./helper.js"

export class Publish {
    API = {
        upload: 'uploadTrack',
        edit:   'editTrack',
        folder: 'uploadFolder',
        get:    'getTrack',
        delete: 'deleteTrack',
    }
    attributes = {
        el: 'data-publish'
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
                    getElement(form, 'thumb', els, `[${this.attributes.el}="thumb"]`)

                    if (!els['thumb']) return
                    els.thumb.src = data['thumb']
                break;
                case 'track':
                    getElement(form, 'track', els, `[${this.attributes.el}="track"]`)

                    if (!els['track']) return
                    els.track.src = data['track'];
                    els.track.style.display = 'block';
                break;
            }  
        },
        onSubmitUpload: async (e) => {
            e.preventDefault()
            const formData = new FormData(this.upload.form)
            const duration = await this.getMediaDuration(this.upload.data.track);
            formData.append('duration', duration)

            this.sendData(formData, this.API.upload)
        },
        onSubmitEdit: (e) => {
            e.preventDefault()
            const formData = new FormData();
            const form = this.edit.form;

            ['title', 'artist'].forEach((key) => {
                const value = form.elements[key].value;
                if (value !== form.elements[key].defaultValue) {
                    formData.append(key, value)
                }
            })
            const files = form['thumb'].files;
            if (files.length > 0) formData.append('thumb', files[0])

            const isFormEmpty = formData.keys().next().done
            if (!isFormEmpty) {
                formData.append('id', this.edit.data['trackId'])
                this.sendData(formData, this.API.edit)
            }
        },  
        onDeleteEdit: (e) => {
            const button = e.target.closest(`[${this.attributes.el}="delete"]`)
            if (!button) return
            e.preventDefault()

            if (confirm('Are you sure?')) {
                const formData = new FormData()
                formData.append('id', this.edit.data['trackId'])
                this.sendData(formData, this.API.delete)
            }
        },

        onSubmitFolder: (e) => {
            e.preventDefault()

            const { form, data } = this.folder;
            const folder = form.elements['folder[]'];

            data['folder'] = Array.from(folder.files).filter(file => 
                file.type.startsWith('audio/') ||
                /\.(mp3|m4a|wav|wave|flac|ogg|webm)$/i.test(file.name)
            );
            data.playlistId = form.elements['playlist'].value;


            data.chunkIndex   = 0;
            data.chunkSize    = 10;
            data.folderLength = data['folder'].length;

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

        this.state = {
            isListenersInited: false,
        }
    }
    initListeners() {
        // -- Upload form --
        const upload = this.upload.form
        upload?.addEventListener('change', this.handlers.onChange)
        upload?.addEventListener('submit', this.handlers.onSubmitUpload)

        // -- Edit form --
        const edit = this.edit.form
        edit?.addEventListener('change', this.handlers.onChange)
        edit?.addEventListener('submit', this.handlers.onSubmitEdit)
        edit?.addEventListener('click', this.handlers.onDeleteEdit)

        // -- Upload Folder form --
        const folder = this.folder.form
        folder?.addEventListener('submit', this.handlers.onSubmitFolder)


        // -- Global listeners --
        if (this.state.isListenersInited) return

        window.addEventListener('initEditForm', (e) => {
            this.edit.data['trackId'] = e.detail.id
            this.initEditForm()
        })
        
        this.state.isListenersInited = true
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
                   

                    data.chunkIndex++
                    this.getFolderChunk();
                break;
                default: 
                    emit('toast', res);
                break;
            }
        })
    }

    initEditForm() {
        fetch(`${BASE_URL}API/Tracks/${this.API.get}?id=${this.edit.data['trackId']}`)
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
    async getFolderChunk() {
        const data = this.folder.data;

        const start = data.chunkIndex * data.chunkSize;

        if (start >= data.folderLength) return;

        const chunk = data['folder'].slice(start, start + data.chunkSize);

        const formData = new FormData();
        
        for (const track of chunk) {
            const duration = await this.getMediaDuration(track);

            formData.append('playlist', data.playlistId);
            formData.append('folder[]', track);
            formData.append('durations[]', duration);
        }

        this.sendData(formData, this.API.folder)
    }


    init() {
        this.upload.form = document.getElementById(`publish-upload`)
        this.folder.form = document.getElementById(`publish-folder`)
        this.edit.form   = document.getElementById(`publish-edit`)
        
        this.initListeners()
    }
    destroy() {
        // -- Upload form --
        const upload = this.upload.form
        upload?.removeEventListener('change', this.handlers.onChange)
        upload?.removeEventListener('submit', this.handlers.onSubmitUpload)

        // -- Edit form --
        const edit = this.edit.form
        edit?.removeEventListener('change', this.handlers.onChange)
        edit?.removeEventListener('submit', this.handlers.onSubmitEdit)
        edit?.removeEventListener('click', this.handlers.onDeleteEdit)

        // -- Upload Folder form --
        const folder = this.folder.form
        folder?.removeEventListener('submit', this.handlers.onSubmitFolder)

       

        Object.keys(this).forEach(key => {
            const excludes = ['API', 'attributes', 'handlers', 'state']
            if (excludes.includes(key)) return;

            if (['upload', 'edit', 'folder'].includes(key)) {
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

    // -- Helper methods --
    updateProgress(element, percent) {
        if (!element) return;
        const clamped = Math.max(0, Math.min(100, percent)); 
        element.style.transform = `scaleX(${clamped}%)`;
    }
    getMediaDuration(file) {
        if (!file) return;
        const isString = typeof file === 'string';
        return new Promise((res) => {
            const audio = new Audio()
            audio.preload = 'metadata';
            audio.src = isString ? file : URL.createObjectURL(file);

            audio.onloadedmetadata = () => {
                if (isString) URL.revokeObjectURL(audio.src)
                res(Math.floor(audio.duration));
            };
        });
    }
}