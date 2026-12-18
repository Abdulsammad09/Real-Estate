<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\AssignLeadRequest;
use App\Http\Requests\Panel\StoreLeadNoteRequest;
use App\Http\Requests\Panel\UpdateLeadStatusRequest;
use App\Http\Resources\LeadNoteResource;
use App\Http\Resources\LeadResource;
use App\Models\Lead;
use App\Services\LeadService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private LeadService $leads) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Lead::class);

        return LeadResource::collection(
            $this->leads->queryFor($request->user(), $request)->paginate($request->integer('per_page', 15))
        );
    }

    public function trackCounts(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Lead::class);

        return response()->json([
            'data' => $this->leads->trackCounts($request->user()),
        ]);
    }

    public function export(Request $request): StreamedResponse
    {
        $this->authorize('export', Lead::class);

        return $this->leads->export($request->user(), $request);
    }

    public function show(Lead $lead): LeadResource
    {
        $this->authorize('view', $lead);

        return new LeadResource($lead->load($this->leads->detailRelations()));
    }

    public function updateStatus(UpdateLeadStatusRequest $request, Lead $lead): LeadResource
    {
        $this->authorize('update', $lead);

        return new LeadResource($this->leads->updateStatus($lead, $request->validated('status')));
    }

    public function assign(AssignLeadRequest $request, Lead $lead): LeadResource
    {
        $this->authorize('assign', $lead);

        return new LeadResource($this->leads->assign($lead, $request->integer('agent_id')));
    }

    public function storeNote(StoreLeadNoteRequest $request, Lead $lead): JsonResponse
    {
        $this->authorize('addNote', $lead);

        $note = $this->leads->addNote($lead, $request->user(), $request->validated('note'));

        return (new LeadNoteResource($note))->response()->setStatusCode(201);
    }
}
