<?php
// config/events.php

return [
    /*
    |--------------------------------------------------------------------------
    | Event Discovery
    |--------------------------------------------------------------------------
    |
    | When enabled, Laravel automatically scans app/Listeners for classes
    | with handle() methods and registers them for their type-hinted events.
    |
    | Disabled here because we map listeners explicitly in
    | App\Providers\EventServiceProvider::$listen. Leaving discovery on
    | causes each listener to fire twice (class form + method form).
    |
    */

    'discovery' => false,
];