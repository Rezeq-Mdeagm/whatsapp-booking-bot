import { makeBot } from "./bot.ts";
Deno.serve(makeBot((k) => Deno.env.get(k)));
