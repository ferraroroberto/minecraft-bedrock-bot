"""Remote-control security contract: this bot's redirect, replay and ticket behaviour.

The bot is a headless Node client that joins a Realm. It runs no HTTP server, no webhook route and
no WebSocket route, and it fetches no URL a request, payload or stored setting hands it. So each
control below is exempt, with the reason the surface does not exist. The security ratchet reads
the markers; the checks themselves live in fleet_ratchets.security_contract. Contract:
docs/ratchets/safety/security-ratchet.md ("Safe remote control").

Revisit an exemption the day the bot gains the matching surface: call the check from a real test
here instead of exempting it.
"""

# security-contract-exempt: redirect: the only outbound HTTP is the Anthropic SDK call to the model hub, whose base URL is the owner's own LLM_BASE_URL setting (default loopback); nothing a Realm player, a request or a payload says is ever fetched, so there is no redirect to a metadata address to refuse

# security-contract-exempt: replay: the bot serves no webhook route and receives no signed delivery; it is an outbound-only Realm client, so there is no delivery to replay

# security-contract-exempt: ticket: the bot opens no WebSocket route and mints no socket ticket; its signalling websocket is an outbound client connection authenticated by the Xbox session, not a page-redeemed ticket
