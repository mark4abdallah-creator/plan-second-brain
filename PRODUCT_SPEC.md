# Plan Product Specification

## Product vision

Plan is a simple AI-powered life organiser and personal second brain. The user should be able to think out loud in one place; Plan turns natural-language input into organised information and helps the user remember, plan and think.

The core product pillars are:

1. Capture everything.
2. Organise automatically.
3. Remember relevant information.
4. Help the user plan.
5. Help the user think.

## Experience

- **Opening experience:** both a useful dashboard and an immediately accessible AI chat experience.
- **AI behaviour:** both reactive organisation of user input and helpful proactive assistance.
- **Proactivity:** balanced. Surface useful reminders and context without overwhelming the user.
- **Calendar planning:** suggest proposed changes; never silently reschedule or create commitments on the user's behalf.
- **Primary navigation:** Today, AI Chat, Calendar and My Life.

## Supported input

- Text chat.
- Voice messages.
- Images and screenshots.

Text chat is the first implemented input. Voice and image capture are planned Android capabilities.

## Life categories

1. Tasks and reminders.
2. Calendar and appointments.
3. Ideas and projects.
4. Daily habits and routines.
5. Notes and personal knowledge.
6. Shopping lists.
7. Goals and ambitions.
8. Work and career.
9. Finances and expenses.
10. Travel and important dates.
11. Books, movies and recommendations.
12. Documents and passwords.
13. Health and fitness.
14. Home and personal responsibilities.

### Credential handling

The Documents and passwords category is for document references and secure-account reminders, not storage of actual passwords, recovery phrases, API keys or authentication codes. Those belong in the user's device password manager. Plan must not ask the model to process or remember credentials.

## Platform and implementation

- Android first.
- React Native + Expo + TypeScript.
- Supabase Auth, PostgreSQL, RLS and Edge Functions.
- OpenAI calls exclusively from secure server-side functions.
- SQLite for local capture/history and offline support.
- SecureStore for authentication tokens.

## Product safety

- Clearly distinguish a saved item from a proposal awaiting approval.
- Ask for clarification when intent or target is ambiguous.
- Require explicit approval for higher-impact actions.
- Do not silently change calendar commitments.
- Do not claim persistence until the database confirms it.
- Keep each user's records isolated through RLS.
- Do not store passwords or authentication secrets.
