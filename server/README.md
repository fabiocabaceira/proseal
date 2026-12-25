# ProSeal forms endpoint

This service receives the quote form and the application form of the ProSeal website. It examines each request, then sends an email to ProSeal through an SMTP server. It also sends a short confirmation to a visitor who gave an email address.

The service is plain JavaScript for Node 22 or later. Its only runtime dependency is `nodemailer`.

## Files

| File | Purpose |
|---|---|
| `handler.mjs` | The core. `handle(request, env, client)` takes a Web `Request` and returns a `Response`. |
| `validate.mjs` | The rules for the fields and for the CV file. |
| `mail.mjs` | The two emails and the SMTP connection. |
| `index.mjs` | The Node adapter. It listens on `PORT` and calls the handler. |
| `sink.mjs` | The test mailbox: an SMTP server that keeps each message in `.mailbox`. |
| `mailbox.mjs` | Prints or empties the test mailbox. |
| `dev.mjs` | Starts the test mailbox and the endpoint together. |

## Run it locally

Do these steps from the root of the repository.

1. Install the dependencies: `npm ci --prefix server`
2. Start the endpoint and the test mailbox: `node server/dev.mjs`
3. Make sure that the endpoint answers: `curl http://127.0.0.1:8791/health`
4. Start the website with the variable `VITE_FORMS_ENDPOINT` set to `http://127.0.0.1:8791/`.
5. Send a form, then read the test mailbox: `node server/mailbox.mjs`
6. Empty the test mailbox: `node server/mailbox.mjs clear`
7. To stop the two servers, press Ctrl+C.

The endpoint listens on port 8791 and the test mailbox listens on port 2525. The test mailbox accepts each message and sends none. Thus no email leaves the computer.

`dev.mjs` sets local values for the environment variables. `PORT`, `HOST`, `SMTP_PORT`, `ALLOWED_ORIGINS` and `RATE_LIMIT_MAX` keep a value that is already set. Thus a test can start `dev.mjs` with its own `RATE_LIMIT_MAX` or `ALLOWED_ORIGINS`. `dev.mjs` always replaces `SMTP_HOST`, `MAIL_FROM`, `MAIL_TO_QUOTES` and `MAIL_TO_CAREERS`, and it removes `SMTP_USER` and `SMTP_PASS`. Thus the test messages go to the test mailbox, also when the shell has the values of production.

### From a test

A test can start the two servers from Node without a shell. This also works on Windows.

```js
import { spawn } from 'node:child_process';
import { emptyMailbox, readMailbox } from './server/sink.mjs';

const child = spawn(process.execPath, ['server/dev.mjs'], { stdio: 'inherit' });
// wait until GET http://127.0.0.1:8791/health answers 200, then run the test
child.kill();
```

`readMailbox()` returns the messages, the oldest first. `emptyMailbox()` deletes them.

| Property of a message | Content |
|---|---|
| `envelope` | `from` and `to`, as the SMTP server received them |
| `headers` | One `{ name, line }` for each header of the message |
| `from`, `to`, `replyTo`, `subject`, `text` | The parsed message |
| `attachments` | `filename`, `contentType`, `size` and `sha256` of each file |
| `eml` | The path of the full message on the disk |

## Requests

Send a `POST` request with a `multipart/form-data` body. The field `form` is `quote` or `apply`.

| Form | Field | Rule |
|---|---|---|
| `quote` | `job` | Required, 2 to 80 characters |
| `quote` | `place` | Optional, 200 characters at most |
| `quote` | `details` | Optional, 4000 characters at most, line breaks stay |
| `quote` | `name` | Required, 2 to 100 characters |
| `quote` | `phone` | Required, a valid phone number, 30 characters at most |
| `quote` | `email` | Optional, a valid email address, 254 characters at most |
| `apply` | `role` | Required, 2 to 80 characters |
| `apply` | `name` | Required, 2 to 100 characters |
| `apply` | `email` | Required, a valid email address, 254 characters at most |
| `apply` | `phone` | Optional, a valid phone number, 30 characters at most |
| `apply` | `message` | Optional, 4000 characters at most, line breaks stay |
| `apply` | `cv` | Optional file: PDF, DOC or DOCX, 5 MB at most |
| both | `source` | Optional, cut at 200 characters. An empty value becomes `direct`. |
| both | `subject` | The trap for bots. It must be empty. |

A valid phone number has only digits, `+`, spaces, parentheses, hyphens and dots. It has 7 to 15 digits. A no-break space counts as a space.

A valid email address has no dot at the start or at the end of the name before the `@`, and no two dots together.

The endpoint examines the extension of the CV and its first bytes. It does not use the type that the browser declares. Then it replaces the file name with a clean one.

The website keeps the field `subject` hidden and empty. When this field has text, the endpoint answers 200 and sends no email.

| Status | Body | Cause |
|---|---|---|
| 200 | `{"ok":true,"ref":"Q-7K2M9XQ4"}` | The SMTP server accepted the message to ProSeal. |
| 400 | `{"ok":false,"error":"bad_request"}` | The body is not `multipart/form-data`. |
| 403 | `{"ok":false,"error":"origin"}` | The `Origin` header is not in `ALLOWED_ORIGINS`. |
| 405 | `{"ok":false,"error":"method"}` | The method is not `POST`, `OPTIONS`, or `GET /health`. |
| 413 | `{"ok":false,"error":"too_large"}` | The body is larger than 5 MB plus 128 KB. |
| 422 | `{"ok":false,"error":"validation","fields":{"phone":"..."}}` | One message for each field that is not correct. |
| 429 | `{"ok":false,"error":"rate_limited"}` | Too many requests from one address. `Retry-After` gives the seconds to wait. |
| 503 | `{"ok":false,"error":"busy"}` | The endpoint is at work on 8 requests. `Retry-After` gives the seconds to wait. |
| 500 | `{"ok":false,"error":"server"}` | An error that was not expected. |
| 502 | `{"ok":false,"error":"server"}` | The SMTP server did not accept the message to ProSeal. |

For an IPv6 address, the rate limit counts the first four groups (the /64 network), because one connection has that whole network. An upload that does not end in 150 seconds is stopped.

`GET /health` answers 200 with `{"ok":true}`. An `OPTIONS` request from a permitted origin answers 204.

A request without an `Origin` header does not come from a browser page. The endpoint accepts it. The rate limit and all the rules for the fields stay in effect.

The confirmation to the visitor has fixed text and the reference only. It does not repeat the text that the visitor typed. Its `Reply-To` is the mailbox that received the request. The endpoint answers when the SMTP server has accepted the message to ProSeal. It sends the confirmation after that and does not wait for it. If the SMTP server refuses the confirmation, the request is still successful.

## Environment variables

`.env.example` has the names. Secrets stay in the environment and in `.env`, which git ignores.

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `PORT` | No | `8791` | The port of the endpoint. |
| `HOST` | No | `127.0.0.1` | The address that the endpoint listens on. |
| `ALLOWED_ORIGINS` | Yes | None | The origins that can send a form, with commas between them. Example: `https://www.example.com` |
| `TRUST_PROXY` | No | Off | `1` when one reverse proxy is in front of the endpoint. See the deployment steps. |
| `RATE_LIMIT_MAX` | No | `5` | The number of requests that one address can send in one window. |
| `RATE_LIMIT_WINDOW_S` | No | `600` | The length of the window, in seconds. |
| `MAIL_FROM` | Yes | None | The sender of the two emails. |
| `MAIL_TO_QUOTES` | Yes | None | The mailbox that receives the quote requests. |
| `MAIL_TO_CAREERS` | Yes | None | The mailbox that receives the applications. |
| `SMTP_HOST` | Yes | None | The SMTP server. |
| `SMTP_PORT` | No | `587` | Port 465 uses TLS from the start of the connection. |
| `SMTP_USER` | No | None | The SMTP user. With a user, the endpoint sends only on an encrypted connection. |
| `SMTP_PASS` | No | None | The SMTP password. |

The endpoint does not start when `MAIL_FROM`, `MAIL_TO_QUOTES`, `MAIL_TO_CAREERS` or `SMTP_HOST` is empty.

## Deployment on a VPS behind a reverse proxy

The endpoint has no host at this time. Do these steps when it gets one.

1. Copy the `server` folder to the VPS. In that folder, install the runtime dependency: `npm ci --omit=dev`
2. Copy `.env.example` to `.env` and give each variable its value. Put a value that has a `#` in double quotes, because a `#` starts a comment. Keep `.env` out of git, because it has the SMTP password.
3. Start the endpoint with `npm start`. Use a service manager, for example systemd, so that the endpoint starts again after the VPS starts.
4. In the reverse proxy, send one HTTPS address to `127.0.0.1` and the port of the endpoint. Set a limit of 6 MB for the request body.
5. Set `TRUST_PROXY=1`. Make sure that the reverse proxy writes the address of the visitor as the last entry of `X-Forwarded-For`.
6. Set `ALLOWED_ORIGINS` to the origin of the website.
7. Build the website with `VITE_FORMS_ENDPOINT` set to the HTTPS address of the endpoint. GitHub Pages builds the website in `.github/workflows/pages.yml`, which reads this address from the repository variable `FORMS_ENDPOINT` (Settings, Secrets and variables, Actions, Variables). While that variable is empty, the two forms show the message to send by email.
8. Make sure that `GET /health` answers 200. Then send one quote and one application from the website.

Notes:

- The rate limit is in the memory of one process. Run one process only. A restart of the process clears the limit.
- `TRUST_PROXY=1` is correct for one reverse proxy only. With a second proxy in front, many visitors share one address and the rate limit stops them.
- The log has one JSON line for each `POST` request and for each request that the handler refuses: the time, the form, the reference and the result. When the visitor gave an email address, a second line gives the result of the confirmation. The log has no personal data.
- The domain of `MAIL_FROM` must permit the SMTP server to send for it (SPF and DKIM). If it does not, the emails can go to the spam folder.
- `handler.mjs` and `validate.mjs` use only Web-standard interfaces. For a serverless host, write a new adapter that calls `handle(request, env, { ip })`. Replace `mail.mjs` if that host cannot open an SMTP connection, or if it stops the function at the answer: the confirmation is sent after the answer.
