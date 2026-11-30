import { htmlspecialchars, timeAgo   } from "./modules/helper.js"

export const Templates = {
    trackCard(data) {
        return `
        <a class="track-card" href="listen?track=${data.id}">
            <div class="track-card__thumb f-row-center">
                <img src="${data.thumb}" alt="Thumb of ${htmlspecialchars(data.title)}">
            </div>
            <div class="track-card__details f-row">
                <div class="track-card__left">
                    <h3 class="track-card__title">
                        ${htmlspecialchars(data.title)}
                    </h3>
                    <p class="track-card__artist">
                        ${htmlspecialchars(data.artist)}
                    </p>
                </div>
                <div class="track-card__right">
                    <button class="context-btn" data-context-btn data-context-id="${data.id}" data-no-spa>
                        ${icons.dots}
                    </button>
                </div>
            </div>
        </a>
        `
    },
    contextMenu(btns) {
        return `
        <ul class="context__list">
        ${
            Object.entries(btns).map(([key, btn]) => {
            if (btn.type === 'custom') {
                return `
                <li class="context__item">
                    ${ btn.element }
                <li>
                `
            }
            return `
            <li class="context__item">
                <button class="context__btn ${btn.classes.join('')}" 
                ${contextAttrs(btn.attrs)}>
                    ${btn.value}
                </button>
            </li>
            `
    
            }).join('')
        }
        </ul>
        `
    },
    playlistDetails(details) {
        return `
        <h1 class="pl-view__title">
            ${details['title']}
        </h1>
        `
    },
    playlistList(tracks) {
        return tracks.map(({id, title, artist, thumb}) => {
            return `
            <button class="track f-row" data-pl-id="${id}">
                <div class="track__thumb">
                    <img src="${thumb}">
                </div>
                <div class="track__body">
                    <h3 class="track__title">
                        ${title}
                    </h3>
                    <p class="track__artist">
                        ${artist}
                    </p>
                </div>
            </button>
            `
        }).join('');
    },
    playlistCard(data) {
        return `
        <article class="pl-card" data-pl="${data.playlistId}">
            <div class="pl-card__thumbs f-row-center">
            ${ data.thumbs.length > 0 && Array.isArray(data.thumbs) ?
                data.thumbs.map((thumb) => {
                    return `
                    <div class="pl-card__thumb">
                        <img src="${thumb}" alt="Thumb of ${htmlspecialchars(data.title)} playlist">
                    </div> 
                    `
                }).join('') : `
                <div class="pl-card__thumb">
                    <img src="assets/images/default-thumb.jpg" alt="Thumb of ${htmlspecialchars(data.title)} playlist">
                </div> 
                `
            }
            </div>
            <div class="pl-card__details f-row">
                <div class="pl-card__left">
                    <h3 class="pl-card__title">
                        ${htmlspecialchars(data.title)}
                    </h3>
                    <p class="pl-card__amount">
                        ${data.amount} tracks
                    </p>
                </div>
                <div class="pl-card__right">
                    <button class="context-btn" data-context-btn data-context-id="${data.playlistId}" data-no-spa>
                        ${icons.dots}
                    </button>
                </div>
            </div>
        </article>
        `
    },
    playlistEditTrack(track) {
        return `
        <div class="track f-row-between" data-pl-publish-id="${track.id}">
            <div class="track__thumb">
                <img src="${track.thumb}" alt="Thumb of ${track.title}">
            </div>
            <div class="track__body">
                <h3 class="track__title">
                    ${track.title}
                </h3>
                <p class="track__artist">
                    ${track.artist}
                </p>
            </div>
            <div class="track__control f-column-center">
                <button class="btn--secondary" data-pl-publish-btn="delete" type="button">
                    <svg class="edit__delete--inactive" viewBox="0 -960 960 960">
                        <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/>
                    </svg>
                    <svg class="edit__delete--active" viewBox="0 -960 960 960">
                        <path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"/>
                    </svg>
                </button>

                <button class="btn--secondary" data-pl-publish-btn="moveUp" type="button">
                    <svg viewBox="0 -960 960 960">
                        <path d="M480-528 296-344l-56-56 240-240 240 240-56 56-184-184Z"/>
                    </svg>
                </button>
                <button class="btn--secondary" data-pl-publish-btn="moveDown" type="button">
                    <svg viewBox="0 -960 960 960">
                        <path d="M480-528 296-344l-56-56 240-240 240 240-56 56-184-184Z"/>
                    </svg>
                </button>
            </div>
        </div>
        `
    },


    toast(message, issues = []) {
        return `
        <p class="toast__message">${message}</p>
        ${issues.length > 0 ? Templates.toastList(issues) : '' }
        `
    },
    toastList(issues) {
        return `
        <button class="toast__more" data-toast-btn="more">show more</button>
        <div class="toast__issues f-column" data-toast="issues">
        ${
            issues.map(({title, items}) => {
                return `
                <div class="issue">
                    <h4 class="issue__title">
                        ${title}:
                    </h4>
                    <ul class="issue__list">
                    ${  Array.isArray(items) ?
                        items.map((value) => { return `<li>${value}</li>`; }).join('')
                        :
                        Object.entries(items).map(([key, value]) => {
                            return `<li>${key}: ${value}</li>`
                        }).join('')
                    }
                    </ul>
                </div>
                `
            }).join('')
        }
        </div>
        `
    },

}

const icons = {
    private: `
    <svg width="24px "height="24px" viewBox="0 -960 960 960">
        <path d="M240-80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h40v-80q0-83 58.5-141.5T480-920q83 0 141.5 58.5T680-720v80h40q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Zm0-80h480v-400H240v400Zm296.5-143.5Q560-327 560-360t-23.5-56.5Q513-440 480-440t-56.5 23.5Q400-393 400-360t23.5 56.5Q447-280 480-280t56.5-23.5ZM360-640h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80ZM240-160v-400 400Z"/>
    </svg>
    `,
    public: `
    <svg width="24px" height="24px" viewBox="0 -960 960 960">
        <path d="M240-160h480v-400H240v400Zm296.5-143.5Q560-327 560-360t-23.5-56.5Q513-440 480-440t-56.5 23.5Q400-393 400-360t23.5 56.5Q447-280 480-280t56.5-23.5ZM240-160v-400 400Zm0 80q-33 0-56.5-23.5T160-160v-400q0-33 23.5-56.5T240-640h280v-80q0-83 58.5-141.5T720-920q83 0 141.5 58.5T920-720h-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80h120q33 0 56.5 23.5T800-560v400q0 33-23.5 56.5T720-80H240Z"/>
    </svg>
    `,
    views: `
    <svg width="14px" height="14px" viewBox="0 -960 960 960">
        <path d="M320-273v-414q0-17 12-28.5t28-11.5q5 0 10.5 1.5T381-721l326 207q9 6 13.5 15t4.5 19q0 10-4.5 19T707-446L381-239q-5 3-10.5 4.5T360-233q-16 0-28-11.5T320-273Zm80-207Zm0 134 210-134-210-134v268Z"/>
    </svg>
    `,
    dots: `
    <svg width="24px" height="24px" viewBox="0 0 24 24">
        <path d="M12 4a2 2 0 100 4 2 2 0 000-4Zm0 6a2 2 0 100 4 2 2 0 000-4Zm0 6a2 2 0 100 4 2 2 0 000-4Z"></path>
    </svg>
    `
}
function contextAttrs(attrs) {
    const strings = []
    for (const [key, value] of Object.entries(attrs)) {
        if (value) {
            strings.push(`${key}="${value}"`)
        } else {
            strings.push(key)
        }
    }
    return strings.join(' ');
}