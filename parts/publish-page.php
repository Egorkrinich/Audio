<?php
/**
 * @var array $pageData
 */

$playlists = $pageData['playlists']
?>

<form class="edit-track modal" id="publish-edit" data-menu="edit" 
    enctype="multipart/form-data">

    <div class="edit-track__header modal__header f-row">
        <button class="modal__close" data-menu-btn="edit" type="button">
            <svg viewBox="0 -960 960 960">
                <path d="M400-240 160-480l240-240 56 58-142 142h486v80H314l142 142-56 58Z"/>
            </svg>
        </button>
        <h2 class="edit-track__title">Edit video</h2>
        <button class="edit-track__submit modal__submit btn--primary" type="submit">
            Save
        </button>
    </div>

    <div class="edit-track__body modal__body f-row-between">

        <div class="edit-track__fields f-column">

            <div class="edit-track__field f-column">
                <label for="title">Track title</label>
                <input name="title" class="input--primary" 
                minlength="3" maxlength="100" type="text">
            </div>

            <div class="edit-track__field f-column">
                <label for="artist">Artist</label>
                <input name="artist" class="input--primary" 
                minlength="2" maxlength="50" type="text">
            </div>
            <button class="edit-track__delete btn--secondary" data-publish="delete">
                <svg width="24px" height="24px" viewBox="0 -960 960 960">
                    <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/>
                </svg>
            </button>
            
        </div>

        <div class="edit-track__fields">
            <div class="edit-track__field f-column">
                <div class="edit-track__thumb">
                    <img src="assets/images/test.png" alt="" data-publish-el="thumb">
                </div>
                <label for="thumb">Thumb</label>
                <input name="thumb" type="file" accept="image/*">
            </div>
        </div>

    </div>

</form>

<div class="publish">
    <div class="publish__header">
        <h1 class="publish__title">
            Publishment
        </h1>
    </div>
    <div class="publish__forms f-row">
    
    <form class="up-track f-row" id="publish-upload">
        <div class="up-track__fields">

            <div class="up-track__thumb">
                <img src="assets/images/test.png" alt="" data-publish-el="thumb">
            </div>

            <div class="up-track__field f-column">
                <label for="thumb">Thumb</label>
                <input name="thumb" type="file" accept="image/*" required>
            </div>

        </div>
        <div class="up-track__fields f-column">

            <div class="up-track__field">
                <label for="title">Track title</label>
                <input name="title" type="text" class="input--primary" 
                minlength="3" maxlength="100" required>
            </div>

            <div class="up-track__field">
                <label for="artist">Artist name</label>
                <input name="artist" type="text" class="input--primary"
                minlength="2" maxlength="50">
            </div>

            <div class="up-track__field f-column">
                <label for="track">Track</label>
                <input name="track" type="file" accept="audio/*" required>
                <audio class="up-track__player" data-publish-el="track" controls></audio>
            </div>
            
            <button class="btn--primary" type="submit">Add</button>
        </div>
    </form>
    
    <form class="up-track f-row" id="publish-folder">
        <div class="up-track__fields f-column">
            <div class="up-track__field">
                <label for="playlist">Playlist</label>
                <select name="playlist" class="input--primary">
                    <option value="none">none</option>
                    <?php foreach ($playlists as $playlist): ?>
                        <option value="<?= $playlist['id'] ?>">
                          <?= htmlspecialchars($playlist['title']) ?>
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div class="up-track__field f-column">
                <label for="folder">Tracks folder</label>
                <input name="folder[]" webkitdirectory multiple
                accept="audio/*" type="file" data-publish-el="folder">
                <audio class="up-track__player" data-publish-el="track" controls></audio>
            </div>
            
            <button class="btn--primary" type="submit">Add</button>
            <div class="progressBar">
                <div class="progressLine" data-publish-el="progress"></div>
            </div>
        </div>
    </form>
    
    </div>


    <div class="publish__body grid-container" id="track-feed-container"></div>
</div>

