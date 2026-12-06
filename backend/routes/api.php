<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\EmailOtpController;
use App\Http\Controllers\Api\CandidateController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\JobController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PlatformSettingsController;
use App\Http\Middleware\EnsureEmailVerified;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->name('api.login');
Route::post('/register', [AuthController::class, 'register'])->name('api.register');
Route::get('/auth/google/redirect', [AuthController::class, 'googleRedirect'])->name('api.auth.google.redirect');
Route::get('/auth/google/callback', [AuthController::class, 'googleCallback'])->name('api.auth.google.callback');
Route::get('/jobs', [JobController::class, 'index'])->name('api.jobs.index');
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
    });
    Route::post('/logout', [AuthController::class, 'logout'])->name('api.logout');
    Route::get('/me', [AuthController::class, 'me'])->name('api.me');
    Route::put('/me/account', [AuthController::class, 'updateAccount'])->name('api.me.account.update');
    Route::put('/me/password', [AuthController::class, 'updatePassword'])->name('api.me.password.update');
    Route::get('/notifications', [NotificationController::class, 'index'])->name('api.notifications.index');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead'])->name('api.notifications.read-all');
    Route::patch('/notifications/{id}/read', [NotificationController::class, 'markRead'])->name('api.notifications.read');
    Route::get('/jobs/{id}/skill-gap', [JobController::class, 'skillGap'])->middleware(['role:seeker', EnsureEmailVerified::class])->name('api.jobs.skill-gap');

    Route::middleware(['role:seeker,company', EnsureEmailVerified::class])->group(function (): void {
        Route::post('/payments/checkout', [PaymentController::class, 'checkout'])->name('api.payments.checkout');
        Route::get('/payments/history', [PaymentController::class, 'history'])->name('api.payments.history');
        Route::post('/payments/demo-confirm/{paymentId}', [PaymentController::class, 'confirmDemo'])->name('api.payments.demo.confirm');
    });

    Route::middleware(['role:seeker', EnsureEmailVerified::class])->group(function (): void {
        Route::post('/jobs/{id}/apply', [JobController::class, 'apply']);

        Route::prefix('seeker')->group(function (): void {
            Route::get('/profile', [CandidateController::class, 'profile']);
            Route::put('/profile', [CandidateController::class, 'updateProfile']);
            Route::post('/image', [CandidateController::class, 'uploadImage']);
            Route::post('/cv', [CandidateController::class, 'uploadResume']);
            Route::post('/cv/auto-fill', [CandidateController::class, 'autoFillCv']);
            Route::post('/cv/generate', [CandidateController::class, 'generateCv']);
            Route::get('/cv/download', [CandidateController::class, 'downloadCv'])->name('api.seeker.cv.download');
            Route::post('/cv/analyze', [CandidateController::class, 'analyzeCv'])->name('api.seeker.cv.analyze');
            Route::post('/cv/rewrite', [CandidateController::class, 'rewriteCv']);
            Route::post('/jobs/{id}/toggle-save', [CandidateController::class, 'toggleSavedJob'])->name('api.seeker.jobs.toggle-save');
            Route::get('/saved-jobs', [CandidateController::class, 'savedJobs'])->name('api.seeker.saved-jobs');
            Route::get('/recommendations', [CandidateController::class, 'recommendations']);
            Route::get('/applications', [CandidateController::class, 'applications']);
        });
    });

    Route::middleware(['role:company', EnsureEmailVerified::class])->prefix('company')->group(function (): void {
        Route::get('/stats', [CompanyController::class, 'stats'])->name('api.company.stats');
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
        Route::get('/applications/{application}/cv', [CompanyController::class, 'downloadApplicantCv']);
        Route::post('/applications/{application}/ai-review', [CompanyController::class, 'reviewApplicant']);
        Route::patch('/applications/{id}/status', [CompanyController::class, 'updateApplicationStatus']);
    });

    Route::middleware('role:admin')->prefix('admin')->group(function (): void {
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
