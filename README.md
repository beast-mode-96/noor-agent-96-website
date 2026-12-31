# Noor Agent 96

Noor Agent 96 website (public frontend only). Personal AI agent protected by MSR 4096. Core code is private.


Privacy boundary: local memory is ephemeral, no localStorage writes. Online chat is supported only on the dedicated Noor origin and uses a five-minute MSR grant in memory plus per-question consent. The provider receives the question, not the MSR identity or token. No scheduler or action execution is enabled. Existing plaintext demo storage is not migrated or deleted without owner consent.
