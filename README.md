<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Run with Docker

Copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` to a local development
password. Keep the same credentials in `DATABASE_URL`.

```bash
docker compose up --build -d
docker compose logs -f api
```

Compose starts PostgreSQL on host port `5433` and the API on `http://localhost:3000`.
The API container runs database migrations before starting. Check its health at
`http://localhost:3000/health`.

Stop the containers with `docker compose down`. The database and uploaded files
remain in Docker volumes; `docker compose down -v` removes those volumes and
their data.

## Users, roles, and permissions

After migrations, create the initial super administrator with:

```bash
npm run seed:super-admin
```

Login at `POST /auth/login`. Administrators manage accounts through `/users`,
roles through `/roles`, and the route-based permission catalog through
`/permissions`. Permissions are defined for protected HTTP routes in code;
super administrators can assign those permissions to system or custom roles.
Existing admin accounts are migrated to the Super administrator role without
losing their account data.

### Password recovery

Use `POST /auth/forgot-password` with `{ "email": "user@example.com" }` to
request a reset. The endpoint returns the same response whether or not the
account exists. If it is active, the account receives a single-use link that
expires after 30 minutes. Submit its token and a new password to
`POST /auth/reset-password`:

```json
{ "token": "<token-from-email>", "newPassword": "NewStrongPass123!" }
```

Configure SMTP and the frontend reset page in `.env`: `SMTP_HOST`, `SMTP_PORT`,
`SMTP_SECURE`, optional paired `SMTP_USER` and `SMTP_PASSWORD`, `MAIL_FROM`,
and `PASSWORD_RESET_URL`. The token is stored as a hash and invalidated after
use or when a newer reset is requested. Run `npm run migration:run` before
starting the updated API.

The same SMTP configuration delivers welcome emails for new user accounts,
mission-field assignment notices to missionaries, mission-field verification
decisions, and donation receipts or failure notices. Configure a reachable SMTP
provider (Mailtrap Sandbox is suitable for testing). If a welcome email cannot
be delivered, account creation still completes and the failure is logged.
Assignment notices include the mission-field details and the name, role, and
email of the authenticated administrator who made the assignment. In production,
use live SMTP credentials and a sender address verified by your mail provider;
setting `NODE_ENV=production` does not switch Mailtrap Sandbox to live delivery.

The default role names are:

- `Super administrator`: all administrative route permissions except missionary-only
  need submission (`mission_field_needs.create`).
- `Missionary`: submit needs only for their currently assigned mission field,
  create, update, and delete family records only on their own profile, publish
  newsletters under their profile, and upload images. Submitted needs require
  review.
- `Supporter`: authenticated account with no assigned route permissions;
  supporters interact through the public donation and subscription endpoints.

Super administrators can still create custom roles and grant any catalogued
permission to them through `/roles` and `/permissions`.

User creation and updates accept role names from `GET /roles`.

### Missionary onboarding

Missionaries do not self-register; an administrator onboards them. `POST
/missionaries` requires a JWT with the `missionaries.create` permission
(Super administrator) and creates both the profile and login account in one
transaction. Provide `fullName`, `email`, and optional `password`, `phone`,
`bio`, and `photoUrl`.

- When `password` is provided, the account is active immediately and the
  welcome email includes the login credentials.
- When `password` is omitted, the account is created inactive
  (pending activation) and the missionary receives an email with a secure,
  single-use activation link built from `ACCOUNT_ACTIVATION_URL` (valid for
  72 hours). The missionary opens the link, the frontend calls
  `GET /auth/activation/{token}` to display their name and email for
  verification, then `POST /auth/activate` with `{ "token", "newPassword" }`
  to set their password. On success the account becomes active and a JWT is
  returned.
The response includes an access token and the new missionary profile ID. The
profile is created without a mission-field assignment; a Super administrator
assigns it through `PATCH /missionaries/:id/assign` with a mission field ID
and an optional assignment date:

```json
{ "missionFieldId": "<mission-field-uuid>", "assignedAt": "2025-01-15" }
```

The endpoint records the assignment in missionary posting history. The general
`PATCH /missionaries/:id` endpoint remains available for other missionary
updates.
Missionary login tokens also include the linked `missionaryId`; use that
profile ID in requests that create family members.

## Donations with Stripe and Paystack

Start checkout with the public `POST /donations` endpoint. The mission field
must be verified, and an optional mission-field need must also be verified and
belong to that field. Choose `stripe` or `paystack` in `provider`. The API
returns a `reference`, `checkoutUrl`, and `status`; redirect the donor to
`checkoutUrl` to complete payment:

```json
{
  "donorName": "Jane Doe",
  "donorEmail": "jane@example.com",
  "amount": 25,
  "currency": "USD",
  "missionFieldId": "<verified-mission-field-uuid>",
  "provider": "stripe"
}
```

For Paystack, use a currency enabled on your Paystack account (for example
`GHS`) and set `"provider": "paystack"`:

```json
{
  "donorName": "Jane Doe",
  "donorEmail": "jane@example.com",
  "amount": 250,
  "currency": "GHS",
  "missionFieldId": "<verified-mission-field-uuid>",
  "provider": "paystack"
}
```

In either request, you may include `missionFieldNeedId` for a verified need
belonging to that field. Amounts are supplied in major currency units; the API
converts them to minor units for the provider. On success, the response looks
like:

```json
{
  "reference": "MIV-AB12CD34",
  "checkoutUrl": "https://checkout-provider.example/...",
  "status": "pending"
}
```

Redirect the donor to `checkoutUrl`. After payment, check
`GET /donations/:reference` for the status updated by the webhook. Configure
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY`, and
`FRONTEND_URL` in the API environment. Use test keys while testing and live keys
in production. Keep secret keys out of source control.

### Payment webhooks

The public webhook endpoints are:

- Stripe: `https://<your-public-api-domain>/payments/webhooks/stripe`
- Paystack: `https://<your-public-api-domain>/payments/webhooks/paystack`

There is no `/api` prefix in these URLs. They are also listed in Swagger at
`/api/docs` under **payment-webhooks**. Configure HTTPS and make the API
reachable from the payment provider. Do not register `localhost` as a
dashboard webhook URL.

In the Stripe Dashboard, open **Developers → Webhooks**, add a destination using
the Stripe URL above, and subscribe to
`checkout.session.completed`, `checkout.session.expired`,
`checkout.session.async_payment_succeeded`, and
`checkout.session.async_payment_failed`. Open the created endpoint, reveal its
signing secret (`whsec_...`), set it as `STRIPE_WEBHOOK_SECRET`, and restart the
API. For local development, run
`stripe listen --forward-to localhost:3000/payments/webhooks/stripe` and use the
`whsec_...` secret printed by Stripe CLI.

In the Paystack Dashboard, configure the Paystack URL above as the webhook URL
and enable the `charge.success` event. Set the Paystack API secret key as
`PAYSTACK_SECRET_KEY`; Paystack signs webhooks with this key, so there is no
separate Paystack webhook secret.

Both webhook endpoints verify provider signatures using the raw request body.
They update donation status and trigger the corresponding donor receipt or
failure email. The donor-facing redirect is not the authoritative payment
status; use the webhook-updated donation reference/status.

`GET /mission-fields` and `GET /mission-fields/:id` are public and require no
authentication; they return only verified mission fields, verified needs, and
missionary profiles without contact details. Other mission-field, need,
missionary, and missionary-family read endpoints require a logged-in user's
JWT. For example, this includes
`GET /mission-fields/:id/missionary-history`,
`GET /mission-fields/:missionFieldId/needs`,
`GET /mission-field-needs/:id`, `GET /missionaries`, and
`GET /missionaries/:missionaryId/family`.
`POST /family-members` requires a JWT and the `family_members.create`
permission. `PATCH` and `DELETE /family-members/:id` require the
`family_members.update`/`family_members.delete` permissions. A Missionary can
manage family members only on the missionary profile linked to their signed
token.

## Mission-field newsletter subscriptions

Supporters can subscribe to a verified mission field without creating an
account. Submit `POST /newsletter-subscriptions` with an email address, a
`missionFieldId`, and `"consent": true`. Use the returned `subscriptionId` with
`DELETE /newsletter-subscriptions/:subscriptionId` to unsubscribe that email
from that field. Each field subscription is managed separately, and submitting
the same email and field again reactivates it.

Administrators with the `newsletter_subscriptions.read` permission can retrieve
active recipients using
`GET /newsletter-subscriptions/mission-fields/:missionFieldId?page=1&limit=20`.
The Super administrator or the assigned missionary can publish a newsletter
using `POST /missionaries/:missionaryId/newsletters`. The missionary must
already be assigned to a mission field; the newsletter is linked to that
missionary and field, then emailed separately to each active supporter
subscription for that field. Use the missionary profile ID in the path:

```json
{
  "title": "Hope Community Mission update",
  "content": "We are grateful to share an update from the field.\n\nThis month..."
}
```

The response includes the newsletter ID and recipient, sent, and failed email
counts. Failed email attempts are logged and included in `failedCount`; they
require follow-up and are not automatically retried. Run
`npm run migration:run` to create/update the newsletter table and permission
before using this endpoint. Configure live SMTP credentials for production; a
Mailtrap Sandbox inbox captures messages instead of delivering them to
supporters.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
