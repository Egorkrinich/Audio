<!-- Playlist create -->
<form class="pl-create modal" data-menu="playlist" id="create-playlist">
    <div class="pl-create__header modal__header f-row-between">
        <h3 class="pl-create__title">
            Create playlist
        </h3>
        <button type="submit" class="btn--primary">create</button>
    </div>
    <div class="pl-create__body">
        <div class="pl-create__field">
            <label for="title">Title</label>
            <input name="title" type="text" minlength="3" maxlength="50">
        </div>
        <div class="pl-create__field">
            <label for="type">Playlist type</label>
            <select name="type">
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

<div class="playlist">
    <div class="playlist__header f-row-between">
        <h1 class="playlist__title">
            Playlist
        </h1>
        <button class="btn--primary" data-menu-btn="playlist">Create</button>
    </div>
</div>