export class Publish {
    filesURL = {
        thumb: null,
        track: null
    }
    handlers = {
        onChange: (e) => {
            const inp = e.target
            if (inp.name !== "thumb" && inp.name !== "track") return
            const files = inp.files
            if (files.length > 0) {
                const file = files[0]
                this.filesURL[inp.name] = URL.createObjectURL(file)
                
                switch (inp.name) {
                    case 'thumb':
                        const thumb = this.trackForm
                        .querySelector('[data-upload-el="thumb"]')
                        thumb.src = this.filesURL['thumb']
                    break;
                    case 'track':
                        const audio = this.trackForm
                        .querySelector('[data-upload-el="audio"]');
                        audio.src = this.filesURL['track'];
                        audio.style.display = 'block';
                    break;
                }
            }
        },
        onSubmit: (e) => {
            e.preventDefault()
            const data = new FormData(this.trackForm)

            this.collectUpload(data)
        }
    }
    constructor() {
        this.trackForm = null
    }
    initListeners() {
        this.trackForm.addEventListener('change', (e) => {
            this.handlers.onChange(e)
        })
        this.trackForm.addEventListener('submit', (e) => {
            this.handlers.onSubmit(e)
        })
    }
    async collectUpload(data) {
        const duration = await this.getMediaDuration();
        data.append('duration', duration)

        this.sendData(data)
    }
    sendData(data) {
        fetch('API/Tracks/addTrack', {
            method: "POST",
            body: data
        })
        .then((res) => res.json())
        .then((res) => {
            console.log(res)
        })
    }

    getMediaDuration(file = null) {
        return new Promise((res) => {
            const audio = new Audio()
            audio.preload = 'metadata';
            audio.src = file ? URL.createObjectURL(file) :
            this.filesURL['track']

            audio.onloadedmetadata = () => {
                if (file) URL.revokeObjectURL(audio.src)
                res(Math.floor(audio.duration));
            };
        });
    }

    init() {
        this.trackForm = document.getElementById(`upload-track`)
        
        this.initListeners()
    }
    destroy() {
        this.trackForm?.removeEventListener('change', this.handlers.onChange)
        this.trackForm?.removeEventListener('submit', this.handlers.onSubmit)

        for (const key in this.filesURL) {
            const url = this.filesURL[key];

            if (typeof url === 'string' && url.startsWith('blob:')) {
                URL.revokeObjectURL(url)
            }
            this.filesURL[key] = null
        }

    }
}