<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <title>Audio player</title>

    <!-- Styles -->

    <link rel="stylesheet" href="assets/styles/css/main.css">

    <!-- Global data -->

    <script>
        window.BASE_URL = '<?= BASE_URL; ?>';
        window.USER_CONFIG = {
            isMobile: window.matchMedia("(pointer: coarse)").matches
        }
        <?php 
        if (!empty($pageData)) :
        ?>
        window.PAGE_DATA = 
        <?= 
        json_encode($pageData, 
        JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
        ?>
        
        <?php endif; ?>
    </script>
</head>
<body>
    <div id="overlay"></div>
    <div class="context" id="context-menu">        
    </div>
    <div id="toast" class="toast f-column"></div>
    <?php 
        require_once 'sidebar.php';
        require_once 'sticky-player.php';
        require_once 'sticky-playlist.php';
    ?>
    <header class="header f-row">
        <form class="header__search f-row">
            <input class="header__search-input input--primary" type="text">
            <button class="header__search-btn btn--secondary">
                <svg viewBox="0 -960 960 960">
                    <path d="M380-320q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l224 224q11 11 11 28t-11 28q-11 11-28 11t-28-11L532-372q-30 24-69 38t-83 14Zm0-80q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z"/>
                </svg>
            </button>
        </form>
        <div class="header__right"></div>
    </header>