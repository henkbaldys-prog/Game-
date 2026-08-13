/**
 * Architectural decision notes for maintainers.
 *
 * 1. Game packages live under src/games — never import wardogs/* from UI screens.
 * 2. Agents return structured drafts; FactChecker + optional LLM polish produce final copy.
 * 3. Demo mode keeps the product usable without secrets (local RAG + mock STT/vision).
 * 4. Conversation persistence prefers AsyncStorage; Supabase sync is best-effort when configured.
 * 5. Move OpenAI calls behind Supabase Edge Functions before production store launch.
 */
export {};
