import { Templates } from "../Templates.js"

export class TrackFeed {
    constructor() {
        this.containerId = 'track-feed-container'
        this.container = null
    }
    getTracks() {
        fetch(`API/Tracks/getTracks`)
        .then((res) => res.json())
        .then((tracks) => {
            const tracksHTML = tracks
            .map((t) => Templates.trackCard(t)).join('')

            this.container?.insertAdjacentHTML('beforeend', tracksHTML)
        })
    }
    init() {
        this.container = document.getElementById(this.containerId)

        this.getTracks()
    }
    destroy() {}
}