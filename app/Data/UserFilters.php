<?php

namespace App\Data;

use Illuminate\Http\Request;

class UserFilters
{
    public function __construct(
        public readonly string $search,
        public readonly string $countyId,
        public readonly string $subCountyId,
        public readonly string $wardId,
        public readonly string $villageId,
        public readonly string $partnerId,
        public readonly string $role,
        public readonly string $isActive,
        public readonly string $trashed,
        public readonly string $sort,
        public readonly string $dir,
        public readonly int $perPage,
    ) {
    }

    /**
     * @param array<int, string> $allowedSorts
     */
    public static function fromRequest(Request $request, array $allowedSorts): self
    {
        $sort = (string) $request->query('sort', 'created_at');
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'created_at';
        }

        $dir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['', 'with', 'only'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            countyId: (string) $request->query('county_id', ''),
            subCountyId: (string) $request->query('sub_county_id', ''),
            wardId: (string) $request->query('ward_id', ''),
            villageId: (string) $request->query('village_id', ''),
            partnerId: (string) $request->query('partner_id', ''),
            role: (string) $request->query('role', ''),
            isActive: (string) $request->query('is_active', ''),
            trashed: $trashed,
            sort: $sort,
            dir: $dir,
            perPage: max(5, min(100, (int) $request->query('per_page', 15))),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'county_id' => $this->countyId,
            'sub_county_id' => $this->subCountyId,
            'ward_id' => $this->wardId,
            'village_id' => $this->villageId,
            'partner_id' => $this->partnerId,
            'role' => $this->role,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ];
    }
}