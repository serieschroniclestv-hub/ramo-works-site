# Melanin portal demo

The static demo can open the public website and gallery, draft social captions and video briefs, and prepare an email for Omar in the user's mail app. Saved drafts last for the tab session. Posting studios open on their providers' sites. In-portal social publishing still requires a registered provider app, account consent and a private credential store.

For open-ended chat on a developer machine with Node 22+ and an existing Ollama installation, start Ollama with a locally installed chat model, then run the following from this directory.

```sh
OLLAMA_MODEL=your-installed-model node preview.mjs
```

Replace the placeholder with the model name and open http://127.0.0.1:8173. The server binds to loopback and contacts Ollama on port 11434. It supplies the public site profile and recent conversation to the model. The model can answer and draft. It has no tools that publish, charge, or modify accounts. The static preview has built-in responses and a request handoff when a model is unavailable. A hosted private model gateway with client authentication is needed for remote access on Des's phone.

Production requests are editable and explicitly shared by the user. Drafting a brief does not start a video render or authorize spending. Final production pricing depends on the provider, duration and editing scope.

## OpenAI chat for the private preview

From this directory on Node 22+, set `OPENAI_API_KEY` in the server environment using your secret manager. Create a key scoped to the client’s API project and set a monthly key limit before enabling paid calls. Keep the key out of browser code, chat and Git.

```sh
GUIDE_PROVIDER=openai node preview.mjs
```

Open http://127.0.0.1:8173 on that machine. The OpenAI option sends the public site profile and up to 12 recent messages to the Responses API when the guide needs the model. Use sample prompts for the pilot. The request disables response storage and limits output to 800 tokens. The default model is `gpt-5.4-mini`; override it with `OPENAI_MODEL` if needed. Without an explicit provider the preview continues to use Ollama.

For the phone demo, serve the portal and its chat route together behind sign-in on a private HTTPS host. Configure its server secret and request limits before enabling chat there. A static deployment alone cannot run the model route.
