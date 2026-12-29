<?php

use App\Http\Controllers\Api\AcademicCatalogController;
use App\Http\Controllers\Api\AcademicProfileController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CandidateController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\CoursePaymentController;
use App\Http\Controllers\Api\CourseReviewController;
use App\Http\Controllers\Api\EmailOtpController;
use App\Http\Controllers\Api\FeaturedPromotionController;
use App\Http\Controllers\Api\InterviewPrepController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OpportunityController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PlatformSettingsController;
use App\Http\Controllers\Api\SavedOpportunityController;
use App\Http\Middleware\EnsureEmailVerified;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->name('api.login');
Route::post('/register', [AuthController::class, 'register'])->name('api.register');
Route::get('/auth/google/redirect', [AuthController::class, 'googleRedirect'])->name('api.auth.google.redirect');
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback'])->name('api.auth.google.callback');
Route::post('/auth/google/exchange', [AuthController::class, 'googleExchange'])->middleware('throttle:20,1')->name('api.auth.google.exchange');
Route::get('/jobs', [JobController::class, 'index'])->name('api.jobs.index');
Route::get('/majors', [AcademicCatalogController::class, 'majors']);
Route::get('/career-paths', [AcademicCatalogController::class, 'careerPaths']);
Route::get('/majors/{code}/courses', [AcademicCatalogController::class, 'courses']);
Route::get('/opportunities', [OpportunityController::class, 'index']);
Route::get('/opportunities/{id}', [OpportunityController::class, 'show'])->whereNumber('id');
Route::get('/opportunities/{id}/reviews', [CourseReviewController::class, 'index'])->whereNumber('id');
Route::get('/course-reviews/avatar/{token}', [CourseReviewController::class, 'avatar'])
    ->middleware('signed')->name('api.course-reviews.avatar');
Route::get('/companies/{id}', [OpportunityController::class, 'company'])->whereNumber('id');
Route::get('/plans', [PaymentController::class, 'plans'])->name('api.plans.index');
Route::get('/categories', [JobController::class, 'categories']);
Route::get('/platform-config', [PlatformSettingsController::class, 'publicConfig']);
Route::post('/payments/webhook', [PaymentController::class, 'webhook'])->name('api.payments.webhook');
Route::get('/payments/demo-checkout/{paymentId}', [PaymentController::class, 'demoCheckout'])
    ->middleware('signed')->name('api.payments.demo.checkout');

Route::middleware('auth:sanctum')->group(function (): void {
    Route::middleware('role:seeker,company')->prefix('auth/email-otp')->group(function (): void {
        Route::post('/send', [EmailOtpController::class, 'send'])->name('api.auth.email-otp.send');
        Route::post('/verify', [EmailOtpController::class, 'verify'])->name('api.auth.email-otp.verify');
        Route::put('/email', [EmailOtpController::class, 'changeEmail'])->name('api.auth.email-otp.change-email');
    });
    Route::post('/logout', [AuthController::class, 'logout'])->name('api.logout');
    Route::get('/me', [AuthController::class, 'me'])->name('api.me');
    Route::put('/me/account', [AuthController::class, 'updateAccount'])->name('api.me.account.update');
    Route::put('/me/password', [AuthController::class, 'updatePassword'])->name('api.me.password.update');
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead']);

    Route::middleware(['role:seeker,company', EnsureEmailVerified::class])->group(function (): void {
        Route::post('/payments/checkout', [PaymentController::class, 'checkout'])->name('api.payments.checkout');
        Route::get('/payments/history', [PaymentController::class, 'history'])->name('api.payments.history');
        Route::post('/payments/demo-confirm/{paymentId}', [PaymentController::class, 'confirmDemo'])->name('api.payments.demo.confirm');
    });

    Route::middleware(['role:seeker', EnsureEmailVerified::class])->group(function (): void {
        Route::post('/jobs/{id}/apply', [JobController::class, 'apply']);
        Route::post('/jobs/{id}/interview-prep/generate', [InterviewPrepController::class, 'generate']);
        Route::post('/jobs/{id}/interview-prep/evaluate', [InterviewPrepController::class, 'evaluate']);

        Route::prefix('seeker')->group(function (): void {
            Route::get('/courses/{id}/review', [CourseReviewController::class, 'mine'])->whereNumber('id');
            Route::post('/courses/{id}/review', [CourseReviewController::class, 'store'])->whereNumber('id');
            Route::put('/courses/{id}/review', [CourseReviewController::class, 'update'])->whereNumber('id');
            Route::delete('/courses/{id}/review', [CourseReviewController::class, 'destroy'])->whereNumber('id');
            Route::get('/saved-opportunities', [SavedOpportunityController::class, 'index']);
            Route::post('/saved-opportunities/status', [SavedOpportunityController::class, 'status']);
            Route::put('/saved-opportunities/{id}', [SavedOpportunityController::class, 'save'])->whereNumber('id');
            Route::delete('/saved-opportunities/{id}', [SavedOpportunityController::class, 'remove'])->whereNumber('id');
            Route::post('/courses/{id}/checkout', [CoursePaymentController::class, 'checkout'])->whereNumber('id');
            Route::get('/courses/{id}/payment', [CoursePaymentController::class, 'status'])->whereNumber('id');
            Route::get('/profile', [CandidateController::class, 'profile']);
            Route::get('/academic-profile', [AcademicProfileController::class, 'show']);
            Route::put('/academic-profile', [AcademicProfileController::class, 'update']);
            Route::get('/elective-recommendations', [AcademicProfileController::class, 'recommendations']);
            Route::post('/academic-matches', [AcademicProfileController::class, 'matches']);
            Route::put('/profile', [CandidateController::class, 'updateProfile']);
            Route::post('/image', [CandidateController::class, 'uploadImage']);
            Route::get('/applications', [CandidateController::class, 'applications']);
        });
    });

    Route::middleware(['role:company', EnsureEmailVerified::class])->prefix('company')->group(function (): void {
        Route::get('/jobs/{id}/reviews', [CourseReviewController::class, 'company'])->whereNumber('id');
        Route::post('/featured-checkout', [FeaturedPromotionController::class, 'checkout']);
        Route::get('/featured-credits', [FeaturedPromotionController::class, 'credits']);
        Route::post('/jobs/{id}/feature', [FeaturedPromotionController::class, 'feature'])->whereNumber('id');
        Route::get('/featured-promotions/{id}', [FeaturedPromotionController::class, 'show'])->whereNumber('id');
        Route::get('/stats', [CompanyController::class, 'stats'])->name('api.company.stats');
        Route::get('/analytics', [CompanyController::class, 'analytics'])->name('api.company.analytics');
        Route::get('/profile', [CompanyController::class, 'profile']);
        Route::put('/profile', [CompanyController::class, 'updateProfile']);
        Route::post('/verify-request', [CompanyController::class, 'requestVerification']);
        Route::post('/logo', [CompanyController::class, 'uploadLogo']);
        Route::post('/verification-document', [CompanyController::class, 'uploadVerificationDocument']);
        Route::get('/jobs', [CompanyController::class, 'indexJobs']);
        Route::post('/jobs/ai-description', [CompanyController::class, 'writeJobDescription']);
        Route::post('/jobs', [CompanyController::class, 'storeJob']);
        Route::put('/jobs/{id}', [CompanyController::class, 'updateJob']);
        Route::patch('/jobs/{id}', [CompanyController::class, 'updateJob']);
        Route::delete('/jobs/{id}', [CompanyController::class, 'deleteJob']);
        Route::get('/jobs/{id}/applicants', [CompanyController::class, 'applicants']);
        Route::get('/applications/{id}', [CompanyController::class, 'applicantDetails'])->whereNumber('id');
        Route::patch('/applications/{id}/status', [CompanyController::class, 'updateApplicationStatus']);
    });

    Route::middleware('role:admin')->prefix('admin')->group(function (): void {
        Route::get('/course-reviews', [CourseReviewController::class, 'admin']);
        Route::patch('/course-reviews/{reviewId}', [CourseReviewController::class, 'moderate'])->whereNumber('reviewId');
        Route::get('/settings', [PlatformSettingsController::class, 'show']);
        Route::put('/settings', [PlatformSettingsController::class, 'update']);
        Route::get('/subscriptions', [AdminController::class, 'subscriptions']);
        Route::get('/users/{role}/{id}', [AdminController::class, 'userDetails'])->whereIn('role', ['admin', 'seeker', 'company']);
        Route::get('/payments', [PaymentController::class, 'adminIndex']);
        Route::get('/stats', [AdminController::class, 'stats']);
        Route::get('/overview', [AdminController::class, 'stats']);
        Route::get('/verifications', [AdminController::class, 'verifications']);
        Route::patch('/companies/{id}/verify', [AdminController::class, 'verifyCompany']);
        Route::get('/companies/{id}/verification-document', [AdminController::class, 'downloadVerificationDocument'])->whereNumber('id');
        Route::get('/users', [AdminController::class, 'users']);
        Route::post('/users', [AdminController::class, 'createUser']);
        Route::put('/users/{id}', [AdminController::class, 'updateUser']);
        Route::patch('/users/{id}', [AdminController::class, 'updateUser']);
        Route::delete('/users/{role}/{id}', [AdminController::class, 'deactivateUser'])->whereIn('role', ['admin', 'seeker', 'company']);
        Route::get('/job-posts', [AdminController::class, 'jobPosts']);
        Route::get('/job-posts/{id}', [AdminController::class, 'jobPostDetails'])->whereNumber('id');
        Route::put('/job-posts/{id}', [AdminController::class, 'updateJobPost']);
        Route::patch('/job-posts/{id}', [AdminController::class, 'updateJobPost']);
        Route::delete('/job-posts/{id}', [AdminController::class, 'removeJobPost']);
        Route::get('/categories', [AdminController::class, 'categories']);
        Route::post('/categories', [AdminController::class, 'createCategory']);
        Route::put('/categories/{id}', [AdminController::class, 'updateCategory']);
        Route::patch('/categories/{id}', [AdminController::class, 'updateCategory']);
        Route::delete('/categories/{id}', [AdminController::class, 'deleteCategory']);
        Route::get('/jobs', [AdminController::class, 'jobs']);
        Route::post('/jobs', [AdminController::class, 'createJob']);
        Route::put('/jobs/{id}', [AdminController::class, 'updateJob']);
        Route::patch('/jobs/{id}', [AdminController::class, 'updateJob']);
        Route::delete('/jobs/{id}', [AdminController::class, 'deleteJob']);
    });
});
