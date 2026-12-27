# WhatsApp booking bot

Customers book and cancel appointments inside WhatsApp, in Hebrew, Arabic, English or Russian. One installation can serve several businesses.

**Status:** tested with a simulated WhatsApp and database. Not yet connected to a real WhatsApp number.

## Screenshots

These show the browser demo in `demo/index.html`, with sample businesses and customers. In WhatsApp the bot follows a similar flow, using WhatsApp's own buttons and lists.

![A customer picks a day for a haircut in the booking demo](docs/images/overview.png)

| Hebrew | Arabic | Russian |
| --- | --- | --- |
| ![Confirmed haircut booking in Hebrew](docs/images/chat-hebrew.png) | ![Confirmed clinic booking in Arabic](docs/images/chat-arabic.png) | ![Confirmed garage booking in Russian](docs/images/chat-russian.png) |

The owner's list, and the services and hours they can change in the demo:

![Owner's booking list beside the business settings](docs/images/owner-view.png)

## What is here

- `supabase/functions/whatsapp-bot/`: the bot
- `supabase/migrations/`: the database tables, including the rule that blocks double bookings
- `tests/`: run with `npm test` (Node 22.6 or later)
- `demo/index.html`: a browser demo to show business owners. It is separate from the bot and sends nothing.

## Set up

1. Create a Supabase project for the bot, then run `supabase link` and `supabase db push`.
2. Set the three secrets named in `.env.example` in Supabase, under Edge Functions > Secrets. `VERIFY_TOKEN` is any long random text you choose. Never commit real values.
3. Run `supabase functions deploy whatsapp-bot`.
4. Add a business (example below).
5. In the Meta app, under WhatsApp > Configuration, set the callback URL to `https://PROJECT_REF.supabase.co/functions/v1/whatsapp-bot`, enter the same `VERIFY_TOKEN`, and subscribe to `messages`.

```sql
insert into wa_businesses (phone_number_id, owner_phone, name, address, services) values (
  'PHONE_NUMBER_ID_FROM_META', '972500000000',
  '{"he":"סטודיו נועה","ar":"ستوديو نوعا","en":"Studio Noa","ru":"Студия Ноа"}',
  '{"he":"הרצל 12","ar":"شارع هرتسل 12","en":"12 Herzl St","ru":"ул. Герцля, 12"}',
  '[{"name":{"he":"תספורת","ar":"قص شعر","en":"Haircut","ru":"Стрижка"},"price":120,"minutes":45}]');
```

Default hours are 09:00 to 19:00, closed on Saturday. Change `opens`, `closes` (minutes after midnight) and `closed_days` (0 is Sunday).

## Good to know

- The owner texts `bookings`, `תורים`, `حجوزات` or `записи` to see upcoming bookings and customers waiting for a reply.
- Owner alerts arrive only if the owner wrote to the bot in the last 24 hours. That is a WhatsApp rule.
- Not built yet: reminders the day before (they need a template approved by WhatsApp), and a pause while the owner replies personally.
