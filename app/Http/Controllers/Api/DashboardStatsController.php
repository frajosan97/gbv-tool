<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\GbvCase;
use App\Models\Partner;
use App\Models\Survivor;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardStatsController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $avgMinutes = $this->averageResponseMinutes();

        $monthlyResolved = GbvCase::whereBetween('concluded_at', [now()->startOfMonth(), now()])->count();
        $monthlyGoal = max((int) config('kitui.monthly_target', 50), 1);

        $payload = [
            'county' => [
                'population' => (string) config('kitui.population', '1.2M'),
                'area' => (string) config('kitui.area', '30,496 km²'),
                'wards' => (int) DB::table('wards')->count(),
                'facilities' => (int) Partner::query()
                    ->whereHas('organizationType', fn($q) => $q->where('slug', 'hospital'))
                    ->count(),
            ],
            'dashboard' => [
                'active_cases' => ['value' => GbvCase::whereNull('concluded_at')->count()],
                'survivors_helped' => ['value' => Survivor::count()],
                'partner_agencies' => ['value' => Partner::where('status', 'approved')->count()],
                'response_time' => ['value' => $this->formatDuration($avgMinutes)],
            ],
            'monthly' => [
                'resolved' => $monthlyResolved,
                'goal' => $monthlyGoal,
                'percent' => (int) round(min(
                    100,
                    ($monthlyResolved / $monthlyGoal) * 100,
                )),
            ],
            'meta' => ['generated_at' => now()->toIso8601String()],
        ];

        return response()->json($payload);
    }

    private function averageResponseMinutes(): ?int
    {
        $row = GbvCase::query()
            ->whereNotNull('incident_date')
            ->whereNotNull('created_at')
            ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, incident_date, created_at)) as avg_minutes')
            ->first();

        return $row && $row->avg_minutes !== null ? (int) round($row->avg_minutes) : null;
    }

    private function formatDuration(?int $minutes): string
    {
        if ($minutes === null)
            return '—';
        if ($minutes < 60)
            return $minutes . 'm';
        if ($minutes < 1440)
            return round($minutes / 60, 1) . 'h';
        return round($minutes / 1440, 1) . 'd';
    }
}