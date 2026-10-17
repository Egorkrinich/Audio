import SPA from './modules/SPA.js';
import { Player } from './modules/Player.js';
import { AudioEngine } from './modules/AudioEngine.js';

const currentURL = window.location.origin + window.location.pathname
let cleanPath = currentURL.replace(BASE_URL, '').trim() || 'home'

const instances = {
    'TrackFeed':     null,
    'Player-static': null,
    'Player-sticky': null,
    'Publish':       null,
}

new SPA(instances)

instances['AudioEngine'] = new AudioEngine()

instances['Player-sticky'] = new Player()
instances['Player-sticky'].init({
    type: 'sticky',
    engine: instances['AudioEngine']
})

switch (cleanPath) {
    case 'home':
        initHomePage()
    break;
    case 'publish':
        initPublishPage()
    break;
    case 'listen':
        initListenPage()
    break;
}

window.scrollTo(0, 0)

async function initHomePage() {
    const { TrackFeed } = await import('./modules/TrackFeed.js');

    instances['TrackFeed'] = new TrackFeed()
    instances['TrackFeed'].init()
}
async function initPublishPage() {
    const { Publish } = await import('./modules/Publish.js');

    instances['Publish'] = new Publish()
    instances['Publish'].init()
}
async function initListenPage() {
    instances['Player-static'] = new Player()
    instances['Player-static'].init({
        type: 'static',
        engine: instances['AudioEngine']
    })
}


function getCookie(name) {
  	let matches = document.cookie.match(new RegExp(
  	  "(?:^|; )" + name + "=([^;]*)"
  	));
  	return matches ? decodeURIComponent(matches[1]) : undefined;
}