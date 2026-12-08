<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'avatar_url' => $this->avatar_url,
            'badge_number' => $this->badge_number,
            'is_active' => (bool) $this->is_active,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),

            'county' => $this->whenLoaded('county', fn() => $this->county
                ? ['id' => $this->county->id, 'name' => $this->county->name]
                : null),
            'sub_county' => $this->whenLoaded('subCounty', fn() => $this->subCounty
                ? ['id' => $this->subCounty->id, 'name' => $this->subCounty->name]
                : null),
            'ward' => $this->whenLoaded('ward', fn() => $this->ward
                ? ['id' => $this->ward->id, 'name' => $this->ward->name]
                : null),
            'village' => $this->whenLoaded('village', fn() => $this->village
                ? ['id' => $this->village->id, 'name' => $this->village->name]
                : null),

            'partner' => $this->whenLoaded('partner', fn() => $this->partner
                ? ['id' => $this->partner->id, 'name' => $this->partner->organization_name]
                : null),

            'roles' => $this->whenLoaded('roles', fn() => $this->roles
                ->map(fn($r) => ['id' => $r->id, 'name' => $r->name])
                ->values()),
        ];
    }
}