# CSOPESY Finals ACE — v2.3 progress sync release gate

## Local behavior
Existing exam storage keys are preserved. Exam progress, Academy marks and drafts, and keyboard preferences are now exported as a single versioned backup. Legacy exam-only backups are accepted without discarding Academy data. A last-good exam mirror supports recovery; detected competing local tabs refuse stale writes instead of overwriting newer data. Export unsaved progress before reloading a stale tab.

## Cloud provisioning
1. Select the intended Supabase project. Run `supabase/migrations/20261206_ace_progress.sql` in its SQL Editor.
2. Set Auth Site URL and allowed redirect URL to `https://leznerr.github.io/csopesy-finals/`. Ensure email magic-link authentication and delivery work for the intended account. Configure SMTP if required.
3. Set `cloud-config.js` to the project HTTPS URL and its **publishable** client key (`sb_publishable_...`). Never put an elevated key or database password in this public repository.
4. Sign in using the same email on each device. A fresh device downloads existing cloud progress; a device containing differing existing progress is offered a conflict choice. The revision-conditioned database write must succeed before "Synced across devices" is displayed.
5. Before release, test actual login, RLS with two distinct users, laptop-to-phone resume, simultaneous editing/conflict and network failure/retry. The client does not claim cloud activation while configuration is blank.

## Regression commands
```sh
node tests/progress.test.js
node --check progress.js
node --check academy.js
node --check keyboard.js
```

## Release constraint
The local-only UI and storage behavior can be verified independently. Do not treat unit-tested sync decisions or an unapplied migration as proof of live cross-device synchronization. Keep the production site on its existing revision until the applicable release gate is satisfied.
