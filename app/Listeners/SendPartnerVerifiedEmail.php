<?php

namespace App\Listeners;

use App\Events\PartnerVerified;
use App\Notifications\PartnerStatusChanged;

class SendPartnerVerifiedEmail
{
    public function handle(PartnerVerified $event): void
    {
        if (!$event->partner->email) {
            return;
        }

        $event->partner->notify(
            new PartnerStatusChanged($event->partner, 'verified')
        );
    }
}