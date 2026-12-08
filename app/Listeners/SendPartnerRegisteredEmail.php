<?php

namespace App\Listeners;

use App\Events\PartnerRegistered;
use App\Notifications\PartnerStatusChanged;

class SendPartnerRegisteredEmail
{
    public function handle(PartnerRegistered $event): void
    {
        if (!$event->partner->email) {
            return;
        }

        $event->partner->notify(
            new PartnerStatusChanged($event->partner, 'registered')
        );
    }
}