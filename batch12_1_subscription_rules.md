# ExamProfile — Batch 12.1 Subscription Rules

## 1. Core Product Rule
`notificationEligible = isInterested OR isWatchlisted`

- **`isInterested`:** Active (`isArchived: false`) `UserApplication` for `(profile.id, recruitmentId)`.
- **`isWatchlisted`:** `Bookmark` for `(profile.id, recruitmentId)`.
- **Non-Subscribing Actions:** Selecting an examination in `UserProfile.preferredExams`, completing education details, viewing `/jobs/[slug]`, or searching `/jobs` NEVER creates a subscription.

## 2. Lifecycle & History
- Having both Interested and Watchlist produces **one** effective subscription per `User.id` (`Set<string>` deduplication + `@@unique([userId, eventId])`).
- Removing one retains the subscription if the other remains active.
- Removing both stops future notifications while **preserving** historical `CandidateNotification` rows.
- Disabling preference categories in `/notifications` filters future delivery without deleting `Bookmark` or `UserApplication` records.
