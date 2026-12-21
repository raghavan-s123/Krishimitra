# KrishiMitra Phase 2 implementation status

## Implemented in this milestone
- Farmer can rate a closed consultation once (1-5) and leave optional comments.
- Rating ownership is checked against the consultation's farmer; only assigned expert receives the rating.
- Each rating creates a points-ledger entry with the awarded points (1-5 points per rating).
- Expert performance API returns total points, number of ratings, average rating, closed consultation count and feedback history.
- Expert dashboard displays reputation metrics.
- Farmer notification is created for the expert when a consultation is rated.
- Notification mark-as-read now verifies that the notification belongs to the logged-in user.
- Additive SQL migration creates rating and points-ledger tables and an unread-notification index.
- KrishiVision training pipeline upgraded to EfficientNetB0 transfer learning with a fine-tuning stage; inference no longer invents random demo predictions when no model is trained.
- Multilingual E5 embeddings are configured for English/Tamil/Telugu retrieval. Rebuild the FAISS index after this embedding change.
- Optional LoRA fine-tuning script and configurable local-adapter inference path added. Hosted inference remains a temporary fallback until a reviewed adapter is trained and evaluated.
- Database passwords, JWT secret and weather API key moved from committed values to environment variables.

## Not yet implemented / requires further milestone work
- Full WebSocket/STOMP authenticated real-time delivery and browser push subscriptions.
- Student LMS (course authoring, materials, quizzes, progress and certificates).
- Admin CRUD for recommendations, market prices and government schemes.
- Advanced weather provider integration and verified market-data ingestion.
- Full Tamil/Telugu UI translations and speech improvements.
- Expert assignment rules, response-time analytics and moderation tooling.
- Model training itself: the archive does not include a verified Tamil Nadu crop dataset or trained weights.

## Database migration
Back up MySQL, then apply `database/phase2_migration.sql` to the existing `chatbot` database. The Spring Boot JPA setting remains `update` for local development; use versioned migrations and `validate` for production.

## Important
Do not represent the disease model or fine-tuned language adapter as trained until the team supplies a properly licensed, expert-reviewed dataset, runs training and records independent evaluation results.
