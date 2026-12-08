<?php

namespace App\Services;

use App\Exceptions\InterviewSubscriptionRequiredException;
use App\Models\Course;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Support\Facades\Cache;

class InterviewPrepService
{
    public function __construct(
        private readonly AIInsightsService $ai,
        private readonly InterviewAccessService $access,
    ) {}

    public function generate(JobPost $post, Seeker $student): array
    {
        $courseCodes = $student->completed_course_codes ?? [];
        $courses = Course::query()->whereIn('code', $courseCodes)->get(['code', 'name_ar', 'name_en']);
        $courseNames = $courses->pluck('name_en')->all();
        $major = $student->academicMajor;
        $skills = json_decode($post->job?->required_skills ?? '[]', true);
        if (! is_array($skills)) {
            $skills = [];
        }

        $context = [
            'title' => $post->title,
            'description' => $post->content,
            'internship_details' => $post->internship_details,
            'required_skills' => $skills,
            'target_majors' => $post->target_major_codes ?? [],
            'university_requirement' => (bool) $post->is_university_requirement,
            'student_major' => $major?->name_en ?? $student->major,
            'completed_courses' => $courses->map(fn (Course $course) => [
                'code' => $course->code, 'ar' => $course->name_ar, 'en' => $course->name_en,
            ])->all(),
            'completed_credit_hours' => (int) $student->completed_credit_hours,
        ];
        $cacheKey = 'interview_prep:'.hash('sha256', json_encode([$post->post_id, $student->seeker_id, $context]));
        $cached = Cache::get($cacheKey);
        if (is_array($cached)) {
            return $cached + $this->access->status($student->fresh());
        }

        if (! $this->access->claimFreeOrUsePaid($student)) {
            throw new InterviewSubscriptionRequiredException($this->access->plan()?->id);
        }

        $questions = null;
        if (config('services.groq.key')) {
            $questions = $this->ai->interviewQuestions($context);
        }

        $source = $questions === null ? 'fallback' : 'ai';
        if ($questions === null) {
            $questions = $this->fallbackQuestions($post, $major?->name_ar ?? $student->major, $major?->name_en ?? $student->major, $courses->pluck('name_ar')->all(), $courseNames, $skills, $student);
        }

        foreach ($questions as $index => &$question) {
            $question['id'] = $index + 1;
        }
        unset($question);

        $result = ['questions' => $questions, 'source' => $source];
        Cache::put($cacheKey, $result, now()->addDays(30));

        return $result + $this->access->status($student);
    }

    public function evaluate(array $questions, array $answers): array
    {
        $feedback = [];
        $total = 0;
        $answered = 0;

        foreach ($questions as $index => $question) {
            $answer = trim((string) $answers[$index]['answer']);
            $length = mb_strlen($answer);
            $score = 0;
            if ($length > 0) {
                $answered++;
                $score = 35;
            }
            if ($length >= 50) {
                $score += 30;
            }
            if ($length >= 120) {
                $score += 20;
            }
            if (preg_match('/\d|[،,.؛:]/u', $answer)) {
                $score += 15;
            }
            $total += $score;

            $message = $length === 0
                ? ['ar' => 'أضف إجابة لهذا السؤال، ثم اذكر مثالًا من دراستك أو مشروعك.', 'en' => 'Add an answer and give an example from your studies or a project.']
                : ($score >= 80
                    ? ['ar' => 'إجابة واضحة. اربط المثال بمتطلبات التدريب عند المراجعة.', 'en' => 'Clear answer. Connect your example to this internship when reviewing.']
                    : ['ar' => 'أضف مثالًا محددًا، وما فعلته، والنتيجة التي وصلت إليها.', 'en' => 'Add a specific example, what you did, and the result.']);
            $feedback[] = ['id' => $question['id'], 'score' => $score, 'message' => $message];
        }

        $tips = [];
        if ($answered < 6) {
            $tips[] = ['ar' => 'أجب عن الأسئلة الستة لتتدرب على جوانب التدريب المختلفة.', 'en' => 'Answer all six questions to practice each part of the internship.'];
        }
        $tips[] = ['ar' => 'اربط كل إجابة بمادة أنجزتها أو مشروع نفذته، واذكر دورك والنتيجة.', 'en' => 'Connect each answer to a completed course or project, and state your role and result.'];
        $tips[] = ['ar' => 'راجع متطلبات الفرصة وقارن إجاباتك بالنماذج المقترحة.', 'en' => 'Review the opportunity requirements and compare your answers with the samples.'];

        return [
            'readiness_score' => (int) round($total / 6),
            'strengths' => $answered > 0
                ? [['ar' => 'بدأت بصياغة إجابات للأسئلة التدريبية.', 'en' => 'You started putting your practice answers into words.']]
                : [],
            'improvement_tips' => $tips,
            'feedback' => $feedback,
            'source' => 'fallback',
        ];
    }

    private function fallbackQuestions(JobPost $post, ?string $majorAr, ?string $majorEn, array $coursesAr, array $coursesEn, array $skills, Seeker $student): array
    {
        $title = $post->title;
        $majorAr = $majorAr ?: 'تخصصك';
        $majorEn = $majorEn ?: 'your major';
        $courseAr = $coursesAr[0] ?? 'إحدى موادك المنجزة';
        $courseEn = $coursesEn[0] ?? 'one of your completed courses';
        $skill = $skills[0] ?? ($post->internship_details ?: $post->content ?: $title);
        $skill = mb_substr((string) $skill, 0, 100);
        $hours = (int) $student->completed_credit_hours;
        $universityAr = $post->is_university_requirement ? ' هذا التدريب متطلب جامعي؛ كيف ستوثق ما تعلمته؟' : '';
        $universityEn = $post->is_university_requirement ? ' This is a university requirement; how will you document what you learn?' : '';

        return [
            ['question' => ['ar' => "لماذا اخترت تدريب {$title}، وكيف يرتبط بتخصص {$majorAr}؟", 'en' => "Why did you choose the {$title} internship, and how does it relate to {$majorEn}?"],
                'hint' => ['ar' => 'اذكر مهارة تريد تطبيقها وهدفًا تعليميًا واضحًا.', 'en' => 'Mention a skill you want to apply and a clear learning goal.'],
                'sample_answer' => ['ar' => "اخترت {$title} لأنه يتيح لي تطبيق ما تعلمته في {$majorAr}. أريد تطوير مهارة عملية والمساهمة في مهمة حقيقية.", 'en' => "I chose {$title} to apply what I learned in {$majorEn}. I want to build a practical skill and contribute to a real task."]],
            ['question' => ['ar' => "كيف ستستخدم ما تعلمته في {$courseAr} أثناء هذا التدريب؟", 'en' => "How would you use what you learned in {$courseEn} during this internship?"],
                'hint' => ['ar' => 'صف فكرة من المادة وخطوة تطبيق عملية.', 'en' => 'Describe one course concept and a practical step.'],
                'sample_answer' => ['ar' => "سأبدأ بفكرة تعلمتها في {$courseAr}، ثم أطبقها على مهمة صغيرة وأراجع النتيجة مع المشرف.", 'en' => "I would start with a concept from {$courseEn}, apply it to a small task, and review the result with my mentor."]],
            ['question' => ['ar' => "كيف ستتعامل مع مهمة تتطلب {$skill}؟", 'en' => "How would you approach a task involving {$skill}?"],
                'hint' => ['ar' => 'وضح خطوات الفهم والتنفيذ والتحقق.', 'en' => 'Explain how you understand, implement, and check the task.'],
                'sample_answer' => ['ar' => 'سأحدد المطلوب أولًا، وأقسم المهمة إلى خطوات صغيرة، ثم أختبر عملي وأطلب ملاحظات.', 'en' => 'I would clarify the task, break it into small steps, test my work, and ask for feedback.']],
            ['question' => ['ar' => 'احكِ عن موقف عملت فيه مع زملائك لحل مشكلة دراسية أو تقنية.', 'en' => 'Tell us about a time you worked with classmates to solve an academic or technical problem.'],
                'hint' => ['ar' => 'اذكر دورك، وكيف تعاونتم، والنتيجة.', 'en' => 'State your role, how you collaborated, and the result.'],
                'sample_answer' => ['ar' => 'في مشروع جماعي قسمت المهام مع زملائي، وشاركت ما توصلت إليه، ثم راجعنا الحل معًا.', 'en' => 'In a group project, I divided tasks with classmates, shared my findings, and reviewed the solution together.']],
            ['question' => ['ar' => "أنجزت {$hours} ساعة معتمدة. ما الذي تتقنه الآن، وما المهارة التي تريد تطويرها خلال التدريب؟", 'en' => "You have completed {$hours} credit hours. What can you do now, and what skill would you like to develop during the internship?"],
                'hint' => ['ar' => 'كن صريحًا بشأن خبرتك الحالية وخطة تعلمك.', 'en' => 'Be honest about your current experience and learning plan.'],
                'sample_answer' => ['ar' => 'أستطيع تطبيق أساسيات دراستي، وأريد تحسين مهارة تنفيذ المهام العملية من خلال الممارسة والملاحظات.', 'en' => 'I can apply the foundations from my studies and want to improve through practical tasks and feedback.']],
            ['question' => ['ar' => "كيف ستقيس تقدمك في تدريب {$title}؟{$universityAr}", 'en' => "How will you measure your progress in the {$title} internship?{$universityEn}"],
                'hint' => ['ar' => 'اقترح أهدافًا أسبوعية وسجلًا للملاحظات.', 'en' => 'Suggest weekly goals and a record of feedback.'],
                'sample_answer' => ['ar' => 'سأضع هدفًا أسبوعيًا، وأسجل ما أنجزته وما تعلمته، وأراجع ذلك مع المشرف.', 'en' => 'I would set a weekly goal, record what I did and learned, and review it with my mentor.']],
        ];
    }
}
