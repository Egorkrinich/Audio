import SPA          from './modules/SPA.js';
import { Player }   from './modules/Player.js';
import AudioEngine  from './modules/AudioEngine.js';
import Context      from './modules/Context.js';
import Menu         from './modules/Menu.js';
import Toast        from './modules/Toast.js';
import { Playlist } from './modules/Playlist.js';

new Toast()
const currentURL = window.location.origin + window.location.pathname
let cleanPath = currentURL.replace(BASE_URL, '').trim() || 'home'

const instances = {
    'TrackFeed':     null,
    'Player-static': null,
    'Player-sticky': null,
    'Publish':       null,
}
new SPA(instances)
instances['Player-sticky'] = new Player()
instances['Player-sticky'].init({type: 'sticky'})

instances['Playlist'] = new Playlist()
instances['AudioEngine'] = new AudioEngine(instances['Playlist'])


instances['Player-sticky'].setEngine(instances['AudioEngine'])



new Menu()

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
    case 'playlist':
        initPlaylistPage()
    break;
}

window.scrollTo(0, 0)

async function initHomePage() {
    const { TrackFeed } = await import('./modules/TrackFeed.js');
    
    instances['Context'] = new Context()
    instances['Context'].init()

    instances['TrackFeed'] = new TrackFeed()
    instances['TrackFeed'].init()
}
async function initPublishPage() {
    const { TrackFeed } = await import('./modules/TrackFeed.js');
    const { Publish } = await import('./modules/Publish.js');

    instances['Context'] = new Context()
    instances['Context'].init('publish')

    instances['Publish'] = new Publish()
    instances['Publish'].init()

    instances['TrackFeed'] = new TrackFeed()
    instances['TrackFeed'].init()
}
async function initListenPage() {
    instances['Context'] = new Context()
    instances['Context'].init()

    instances['Player-static'] = new Player()
    instances['Player-static'].init({type: 'static'})
    instances['Player-static'].setEngine(instances['AudioEngine'])
}
async function initPlaylistPage() {
    const { PlaylistPublish } = await import('./modules/PlaylistPublish.js')
    
    instances['Context'] = new Context()
    instances['Context'].init('playlist')

    instances['PlaylistPublish'] = new PlaylistPublish()
    instances['PlaylistPublish'].init()
}


function getCookie(name) {
  	let matches = document.cookie.match(new RegExp(
  	  "(?:^|; )" + name + "=([^;]*)"
  	));
  	return matches ? decodeURIComponent(matches[1]) : undefined;
}