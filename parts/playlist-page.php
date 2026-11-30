<!-- Playlist create -->
<form class="create modal" data-menu="playlist" id="playlist-create">
    <div class="create__header modal__header f-row-between">
        <h3 class="create__title">
            Create playlist
        </h3>
        <button type="submit" class="btn--primary">create</button>
    </div>
    <div class="create__body">
        <div class="create__field">
            <label for="title">Title</label>
            <input name="title" type="text" minlength="3" maxlength="50" class="input--primary">
        </div>
        <div class="create__field">
            <label for="type">Playlist type</label>
            <select name="type" class="input--primary">
                <option value="private" selected>
                    private
                </option>
                <option value="public">
                    public
                </option>
            </select>
        </div>
    </div>
</form>
<form class="edit modal f-column" id="playlist-edit" data-menu="edit">

    <div class="edit__header modal__header f-row">
        <button class="modal__close" data-menu-btn="edit" type="button">
            <svg width="24px" height="24px" viewBox="0 -960 960 960">
                <path d="M400-240 160-480l240-240 56 58-142 142h486v80H314l142 142-56 58Z"/>
            </svg>
        </button>
        <h2 class="edit__title">
            Edit playlist
        </h2>
        <button class="edit__submit btn--primary" type="submit">
            Save
        </button>
    </div>


    <div class="edit__body modal__body f-row-between">

        <div class="edit__fields fields">
            <div class="edit__field">
                <label for="title">Playlist title</label>
                <input name="title" class="input--primary"  
                minlength="2" maxlength="100">
            </div>
            <div class="edit__field">
                <label for="type">Playlist type</label>
                <select name="type" class="edit__select input--primary">
                    <option value="private" selected>
                        private
                    </option>
                    <option value="public">
                        public
                    </option>
                </select>
            </div>
        </div>

        <button class="edit__delete btn--secondary"
            data-pl-publish-btn="deletePlaylist" type="button">
            <svg width="24px" height="24px" viewBox="0 -960 960 960">
                <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/>
            </svg>
        </button>

    </div>

    <div class="edit__list f-column" data-pl-publish="list">

    </div>
</form>

<div class="playlist">
    <div class="playlist__header page-header f-row-between">
        <h1 class="playlist__title">
            Playlist
        </h1>
        <button class="btn--primary" data-menu-btn="playlist">Create</button>
    </div>
    <div class="playlist__body grid-container" id="playlists-container">

    </div>
</div>