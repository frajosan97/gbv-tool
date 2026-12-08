<?php

// app/Events/PartnerDeleted.php
namespace App\Events;

use App\Models\Partner;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class PartnerDeleted
{
    use Dispatchable, SerializesModels;

    public function __construct(public Partner $partner)
    {
    }
}