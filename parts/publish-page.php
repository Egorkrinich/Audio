<div class="publish">
    <div class="publish__header">
        <h1 class="publish__title">
            Publishment
        </h1>
    </div>
    <form class="up-track f-row" id="upload-track">
        <div class="up-track__fields">
            <div class="up-track__thumb">
                <img src="assets/images/test.png" alt=""
                data-upload-el="thumb">
            </div>
            <div class="up-track__field f-column">
                <label for="thumb">Thumb</label>
                <input name="thumb" type="file"
                accept="image/*" required>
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
                minlength="3" maxlength="50">
            </div>
            <div class="up-track__field f-column">
                <label for="track">Track</label>
                <input name="track" type="file"
                accept="audio/*" required>
                <audio data-upload-el="audio" controls></audio>
            </div>
            <button class="btn--primary" type="submit">Add</button>
        </div>
    </form>
</div>

