<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class CareerNotification extends Notification
{
    public function __construct(public string $eventType, public array $details) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function databaseType(object $notifiable): string
    {
        return $this->eventType;
    }

    public function toDatabase(object $notifiable): array
    {
        return $this->details;
    }
}
