<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobPost;
use App\Services\InterviewPrepService;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InterviewPrepController extends Controller
{
    public function __construct(
        private readonly InterviewPrepService $prep,
        private readonly OpportunityService $opportunities,
    ) {}

    public function generate(Request $request, int $id): JsonResponse
    {
        $post = $this->internship($id);
        $student = $request->user()->load('academicMajor');

        return ApiResponse::success($this->prep->generate($post, $student));
    }

    public function evaluate(Request $request, int $id): JsonResponse
    {
        $input = $request->validate([
            'answers' => ['required', 'array', 'size:6'],
            'answers.*.id' => ['required', 'integer', 'between:1,6'],
            'answers.*.answer' => ['present', 'nullable', 'string', 'max:3000'],
        ]);
        foreach ($input['answers'] as $index => $answer) {
            if ($answer['id'] !== $index + 1) {
                return ApiResponse::error('Answers must include questions 1 through 6 in order.', ['answers' => ['Invalid question order.']], 422);
            }
        }

        $post = $this->internship($id);
        $student = $request->user()->load('academicMajor');
        $questions = $this->prep->generate($post, $student)['questions'];

        return ApiResponse::success($this->prep->evaluate($questions, $input['answers']));
    }

    private function internship(int $id): JobPost
    {
        return $this->opportunities->matching('internship_provider', null, null)
            ->whereKey($id)->with('job')->firstOrFail();
    }
}
