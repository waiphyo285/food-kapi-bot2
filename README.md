# 🤖 Food Kapi Bot 2

A modern food ordering Telegram bot built with [grammY](https://grammy.dev/) framework and TypeScript. This bot combines the scalable architecture of telegram-bot-template with the food ordering features from the original food-kapi-bot.

## Features

### From telegram-bot-template

- ✅ Scalable TypeScript structure
- ✅ Config loading and validation with Valibot
- ✅ Internationalization (i18n)
- ✅ Structured logging with Pino
- ✅ Ultra-fast server with Hono
- ✅ Both polling and webhook modes
- ✅ Session management
- ✅ Auto chat actions
- ✅ Handling error boundary

### Food Ordering Features

- 🍽️ Multi-shop support
- 🛒 Shopping cart management
- 📦 Order tracking
- 👤 Customer registration and profile management
- 📍 Location sharing for delivery
- 💬 Myanmar language support
- 📊 MongoDB database integration

## Project Structure

```
food-kapi-bot2/
├── locales/              # Localization files
├── src/
│   ├── bot/             # Bot logic
│   │   ├── features/    # Bot features (food-order, admin, etc.)
│   │   ├── handlers/    # Command handlers
│   │   ├── middlewares/ # Bot middlewares
│   │   ├── keyboards/   # Keyboard builders
│   │   └── helpers/     # Helper functions
│   ├── database/        # Database models and connection
│   │   └── models/      # Mongoose models
│   ├── data/            # Static data (shops configuration)
│   ├── server/          # Web server for webhook mode
│   ├── types/           # TypeScript type definitions
│   ├── config.ts         # Application configuration
│   ├── logger.ts        # Logging setup
│   └── main.ts          # Application entry point
└── package.json
```

## Setup

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Configure Environment**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and set:

   - `BOT_TOKEN` - Your Telegram bot token from [@BotFather](https://t.me/BotFather)
   - `BOT_MODE` - `polling` or `webhook`
   - `MONGO_HOST`, `MONGO_PORT`, `DATABASE_NAME` - MongoDB connection details

3. **Start MongoDB**

   ```bash
   # Using Docker
   docker run -d -p 27017:27017 --name mongodb mongo:latest

   # Or use your existing MongoDB instance
   ```

4. **Run the Bot**

   Development mode:

   ```bash
   npm run dev
   ```

   Production mode:

   ```bash
   npm run build
   npm start
   ```

## Technologies

- **grammY** - Modern Telegram bot framework
- **TypeScript** - Type-safe development
- **MongoDB** - Database for orders and customers
- **Mongoose** - MongoDB ODM
- **Pino** - High-performance logging
- **Hono** - Ultrafast web server
- **Valibot** - Schema validation

## License

MIT
