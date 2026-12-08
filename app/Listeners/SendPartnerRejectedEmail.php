<?php

namespace App\Listeners;

use App\Events\PartnerRejected;
use App\Notifications\PartnerStatusChanged;

class SendPartnerRejectedEmail
{
    public function handle(PartnerRejected $event): void
    {
        if (!$event->partner->email) {
            return;
        }

        $event->partner->notify(
            new PartnerStatusChanged($event->partner, 'rejected', $event->reason)
        );
    }
}