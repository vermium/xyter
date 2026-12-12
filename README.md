# Xyter

A multi-purpose Discord bot written in TypeScript with Discord.js. Server owners turn features on themselves.

[![Discord](https://img.shields.io/discord/774981996878626847.svg?label=Discord&logo=Discord&colorB=7289da&style=for-the-badge)](https://go.zyner.org/discord)

Xyter is free software under the GPL. You can self-host it or use the instance hosted by [Zyner](https://zyner.org).

Linux is the supported platform. Global settings come from the environment. Per-server settings are changed in Discord with `/settings`.

## Commands

- **Credits:** balance, gift, top, work, and daily, weekly, and monthly bonuses. Server staff can give, take, set, and transfer credits with `/manage`.
- **Quotes:** post a saved quote. Configure the channel with `/settings`.
- **Reputation:** check and repute. Reputation is global for that bot instance, not per server.
- **Moderation:** prune.
- **Fun:** a random meme from KLIPY.
- **DNS:** look up a domain or IP.
- **Utils:** about and avatar.

## Installation

You need a Discord bot token and a PostgreSQL database. The only database setting is `XYTER_DATABASE_URL`. Copy `.env.example` to `.env` and fill in the token, the client id, and that URL. Write the URL out in full. Compose does not expand `${...}` inside `env_file` values.

`/fun meme` also needs `XYTER_KLIPY_API_KEY`, a key from the [KLIPY Partner Panel](https://partner.klipy.com/). A test key allows 100 calls an hour.

### Docker Compose

The bundled Postgres service uses user `postgres`, password `postgres`, and database `postgres`. From inside the `xyter` container the host name is `postgres`:

```
XYTER_DATABASE_URL=postgresql://postgres:postgres@postgres:5432/postgres
```

```sh
docker compose up -d
```

The `xyter` container waits until Postgres accepts connections, applies migrations, and then starts. The image is `ghcr.io/vermium/xyter:latest`. Adminer is published on port 8080. Choose the PostgreSQL driver and use server `postgres` with the account above.

Postgres data is stored in `./pg`. A directory that already contains a database keeps the account it was created with.

### Node

Use Node 26. Point `XYTER_DATABASE_URL` at a database you can reach. When the bot runs on the host and Compose publishes Postgres, the host is `localhost` instead of `postgres`.

```sh
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm start
```

`npm run dev` compiles in watch mode and sets `XYTER_NODE_ENV=development`. In that mode the bot also registers its commands on the guild in `XYTER_DISCORD_GUILD_ID`.

## License

Released under the [GNU GPL v3](https://www.gnu.org/licenses/gpl-3.0.en.html).
