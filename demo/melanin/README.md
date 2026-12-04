# Melanin portal demo

The static demo can open the public website and gallery, draft social captions and video briefs, and prepare an email for Omar in the user's mail app. Saved drafts last for the tab session. Posting studios open on their providers' sites. In-portal social publishing still requires a registered provider app, account consent and a private credential store.

For open-ended chat on a developer machine with Node 22+ and an existing Ollama installation, start Ollama with a locally installed chat model, then run the following from this directory.

```sh
OLLAMA_MODEL=your-installed-model node preview.mjs
```

Replace the placeholder with the model name and open http://127.0.0.1:8173. The server binds to loopback and contacts Ollama on port 11434. It supplies the public site profile and recent conversation to the model. The model can answer and draft. It has no tools that publish, charge, or modify accounts. The static preview has built-in responses and a request handoff when a model is unavailable. A hosted private model gateway with client authentication is needed for remote access on Des's phone.

Production requests are editable and explicitly shared by the user. Drafting a brief does not start a video render or authorize spending. Final production pricing depends on the provider, duration and editing scope.
